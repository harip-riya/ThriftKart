from fastapi import APIRouter, WebSocket, WebSocketDisconnect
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


def _serialize(data: dict) -> dict:
    """Make a MongoDB document JSON-safe."""
    if "_id" in data:
        data["id"] = str(data.pop("_id"))
    if "created_at" in data and isinstance(data["created_at"], datetime):
        data["created_at"] = data["created_at"].isoformat()
    return data


@router.post("/messages")
async def send_message(msg: Message):
    data = {
        "sender": msg.sender,
        "receiver": msg.receiver,
        "product_id": msg.product_id,
        "text": msg.text,
        "created_at": datetime.utcnow(),
        "read": False,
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