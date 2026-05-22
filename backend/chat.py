from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from database import db
from pydantic import BaseModel
from datetime import datetime
from bson import ObjectId
import json

router = APIRouter()

# ── WebSocket Room Manager ──────────────────────────────────────────────────────
# room_key -> {email: WebSocket}
rooms: dict[str, dict[str, WebSocket]] = {}


def get_room_key(user1: str, user2: str, product_id: str) -> str:
    """Canonical room key — order-independent."""
    pair = sorted([user1, user2])
    return f"{pair[0]}|{pair[1]}|{product_id}"


async def broadcast(room_key: str, payload: dict, exclude: str | None = None):
    """Broadcast JSON payload to every socket in the room."""
    dead: list[str] = []
    for email, ws in rooms.get(room_key, {}).items():
        if email == exclude:
            continue
        try:
            await ws.send_text(json.dumps(payload, default=str))
        except Exception:
            dead.append(email)
    for email in dead:
        rooms[room_key].pop(email, None)


@router.websocket("/ws/chat/{sender:path}/{receiver:path}/{product_id}")
async def websocket_chat(
    websocket: WebSocket,
    sender: str,
    receiver: str,
    product_id: str,
):
    await websocket.accept()
    room = get_room_key(sender, receiver, product_id)
    rooms.setdefault(room, {})[sender] = websocket

    try:
        while True:
            # Keep the connection alive; messages are sent via REST then broadcast
            await websocket.receive_text()
    except WebSocketDisconnect:
        rooms.get(room, {}).pop(sender, None)
        if not rooms.get(room):
            rooms.pop(room, None)


# ── REST endpoints ──────────────────────────────────────────────────────────────

class Message(BaseModel):
    sender: str
    receiver: str
    product_id: str
    text: str


class BlockRequest(BaseModel):
    blocker: str
    blocked: str


class ReportUserRequest(BaseModel):
    reporter: str
    reported: str
    reason: str
    product_id: str | None = None
    context: str | None = None  # optional excerpt / note


class ClearChatRequest(BaseModel):
    requester: str
    other_party: str
    product_id: str


def _serialize(data: dict) -> dict:
    """Make a MongoDB document JSON-safe."""
    if "_id" in data:
        data["id"] = str(data.pop("_id"))
    if "created_at" in data and isinstance(data["created_at"], datetime):
        data["created_at"] = data["created_at"].isoformat()
    return data


# ── Block / Unblock ────────────────────────────────────────────────────────────

@router.post("/block")
async def block_user(req: BlockRequest):
    """Block a user. Upserts to avoid duplicates."""
    existing = await db.blocks.find_one({"blocker": req.blocker, "blocked": req.blocked})
    if existing:
        return {"msg": "already blocked"}
    await db.blocks.insert_one({
        "blocker": req.blocker,
        "blocked": req.blocked,
        "created_at": datetime.utcnow(),
    })
    # Push real-time notification so the blocked user's input disables live
    notif_room = f"notif|{req.blocked}"
    await broadcast(notif_room, {"type": "blocked_by", "by": req.blocker})
    return {"msg": "blocked"}


@router.delete("/block")
async def unblock_user(req: BlockRequest):
    """Unblock a previously blocked user."""
    await db.blocks.delete_one({"blocker": req.blocker, "blocked": req.blocked})
    return {"msg": "unblocked"}


@router.get("/block/check/{user_a}/{user_b}")
async def check_block(user_a: str, user_b: str):
    """
    Returns block status between two users.
    blocked_by_me   — user_a has blocked user_b
    blocked_by_them — user_b has blocked user_a
    """
    by_me = await db.blocks.find_one({"blocker": user_a, "blocked": user_b})
    by_them = await db.blocks.find_one({"blocker": user_b, "blocked": user_a})
    return {
        "blocked_by_me": bool(by_me),
        "blocked_by_them": bool(by_them),
    }


# ── Report User (chat context) ────────────────────────────────────────────────

VALID_REASONS = [
    "Spam or scam",
    "Harassment or abuse",
    "Fake listing",
    "Inappropriate content",
    "Other",
]


@router.post("/report-user")
async def report_user(req: ReportUserRequest):
    if req.reason not in VALID_REASONS:
        raise HTTPException(status_code=400, detail="Invalid reason")

    # Avoid duplicate reports for same reporter+reported pair within 24h
    from datetime import timedelta
    cutoff = datetime.utcnow() - timedelta(hours=24)
    recent = await db.user_reports.find_one({
        "reporter": req.reporter,
        "reported": req.reported,
        "created_at": {"$gte": cutoff},
    })
    if recent:
        return {"msg": "already reported recently"}

    doc = {
        "reporter": req.reporter,
        "reported": req.reported,
        "reason": req.reason,
        "product_id": req.product_id,
        "context": req.context,
        "created_at": datetime.utcnow(),
        "status": "pending",   # pending | reviewed | dismissed
        "source": "chat",
    }
    result = await db.user_reports.insert_one(doc)

    # Log to admin system logs
    await db.logs.insert_one({
        "message": f"User '{req.reporter}' reported '{req.reported}' via chat — {req.reason}",
        "type": "user_report",
        "created_at": datetime.utcnow(),
    })

    return {"msg": "reported", "id": str(result.inserted_id)}


@router.get("/report-user/admin")
async def admin_get_user_reports(status: str = "pending"):
    """Admin endpoint — fetch chat-sourced user reports."""
    query = {"source": "chat"}
    if status != "all":
        query["status"] = status
    reports = await db.user_reports.find(query).sort("created_at", -1).to_list(200)
    return [_serialize(r) for r in reports]


@router.put("/report-user/{report_id}/status")
async def update_report_status(report_id: str, status: str):
    """Admin: mark a report as reviewed or dismissed."""
    if status not in ("reviewed", "dismissed"):
        raise HTTPException(status_code=400, detail="Invalid status")
    await db.user_reports.update_one(
        {"_id": ObjectId(report_id)},
        {"$set": {"status": status, "resolved_at": datetime.utcnow()}},
    )
    return {"msg": "updated"}


# ── Clear Chat ─────────────────────────────────────────────────────────────────

@router.delete("/messages/clear")
async def clear_chat(req: ClearChatRequest):
    """
    Soft-delete: marks messages as cleared_for the requester only.
    The other party still sees their history.
    """
    await db.messages.update_many(
        {
            "product_id": req.product_id,
            "$or": [
                {"sender": req.requester, "receiver": req.other_party},
                {"sender": req.other_party, "receiver": req.requester},
            ],
        },
        {"$addToSet": {"cleared_for": req.requester}},
    )
    return {"msg": "chat cleared"}


# ── Send message (with block check) ───────────────────────────────────────────

@router.post("/messages")
async def send_message(msg: Message):
    # Check if receiver has blocked the sender
    block = await db.blocks.find_one({"blocker": msg.receiver, "blocked": msg.sender})
    if block:
        raise HTTPException(status_code=403, detail="You have been blocked by this user")

    data = {
        "sender": msg.sender,
        "receiver": msg.receiver,
        "product_id": msg.product_id,
        "text": msg.text,
        "created_at": datetime.utcnow(),
        "read": False,
        "cleared_for": [],
    }

    result = await db.messages.insert_one(data)
    data["id"] = str(result.inserted_id)
    data["created_at"] = data["created_at"].isoformat()
    data.pop("_id", None)

    # Broadcast to receiver (sender already has optimistic copy)
    room = get_room_key(msg.sender, msg.receiver, msg.product_id)
    await broadcast(room, data, exclude=msg.sender)

    # Also notify receiver's notification socket if they're elsewhere on the site
    notif_room = f"notif|{msg.receiver}"
    await broadcast(notif_room, {"type": "notification", "from": msg.sender})

    return data


@router.get("/messages/{user1}/{user2}/{product_id}")
async def get_messages(user1: str, user2: str, product_id: str):
    messages = await db.messages.find({
        "product_id": product_id,
        "cleared_for": {"$ne": user1},   # exclude messages cleared by the requester
        "$or": [
            {"sender": user1, "receiver": user2},
            {"sender": user2, "receiver": user1},
        ],
    }).sort("created_at", 1).to_list(100)

    return [_serialize(m) for m in messages]


@router.get("/notifications/{email}")
async def notifications(email: str):
    count = await db.messages.count_documents({
        "receiver": email,
        "read": False,
    })
    return {"count": count}


@router.put("/messages/read/{email}")
async def mark_read(email: str):
    await db.messages.update_many(
        {"receiver": email, "read": False},
        {"$set": {"read": True}},
    )
    return {"msg": "updated"}


@router.get("/conversations/{email}")
async def get_conversations(email: str):
    pipeline = [
        {"$match": {"$or": [{"sender": email}, {"receiver": email}]}},
        {"$sort": {"created_at": -1}},
        {
            "$group": {
                "_id": {
                    "product_id": "$product_id",
                    "buyer": {
                        "$cond": [
                            {"$ne": ["$sender", email]},
                            "$sender",
                            "$receiver",
                        ]
                    },
                },
                "last_message": {"$first": "$text"},
                "last_message_time": {"$first": "$created_at"},
                "seller": {"$first": "$receiver"},
                "buyer": {
                    "$first": {
                        "$cond": [
                            {"$ne": ["$sender", email]},
                            "$sender",
                            "$receiver",
                        ]
                    }
                },
                "product_id": {"$first": "$product_id"},
                "unread_count": {
                    "$sum": {
                        "$cond": [
                            {
                                "$and": [
                                    {"$eq": ["$receiver", email]},
                                    {"$eq": ["$read", False]},
                                ]
                            },
                            1,
                            0,
                        ]
                    }
                },
            }
        },
        {"$sort": {"last_message_time": -1}},
    ]

    convs = await db.messages.aggregate(pipeline).to_list(50)
    result = []
    for c in convs:
        buyer = c["_id"]["buyer"]
        seller = email if buyer != email else c["seller"]
        result.append({
            "product_id": c["product_id"],
            "seller": seller,
            "buyer": buyer,
            "last_message": c["last_message"],
            "last_message_time": (
                c["last_message_time"].isoformat() if c["last_message_time"] else None
            ),
            "unread_count": c["unread_count"],
        })

    return result


# ── Notification WebSocket (global, for unread badge updates) ───────────────────
@router.websocket("/ws/notifications/{email}")
async def ws_notifications(websocket: WebSocket, email: str):
    await websocket.accept()
    room = f"notif|{email}"
    rooms.setdefault(room, {})[email] = websocket
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        rooms.get(room, {}).pop(email, None)
        if not rooms.get(room):
            rooms.pop(room, None)