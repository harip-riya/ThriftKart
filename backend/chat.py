from fastapi import APIRouter
from database import db
from pydantic import BaseModel
from datetime import datetime
from bson import ObjectId

router = APIRouter()

class Message(BaseModel):
    sender: str
    receiver: str
    product_id: str
    text: str

@router.post("/messages")
async def send_message(msg: Message):
    data = {
        "sender": msg.sender,
        "receiver": msg.receiver,
        "product_id": msg.product_id,
        "text": msg.text,
        "created_at": datetime.utcnow(),
        "read": False
    }

    result = await db.messages.insert_one(data)
    data["id"] = str(result.inserted_id)
    return data


@router.get("/messages/{user1}/{user2}/{product_id}")
async def get_messages(user1: str, user2: str, product_id: str):

    messages = await db.messages.find({
        "product_id": product_id,
        "$or": [
            {"sender": user1, "receiver": user2},
            {"sender": user2, "receiver": user1}
        ]
    }).sort("created_at", 1).to_list(100)

    for m in messages:
        m["id"] = str(m["_id"])
        del m["_id"]

    return messages


@router.get("/notifications/{email}")
async def notifications(email: str):

    count = await db.messages.count_documents({
        "receiver": email,
        "read": False
    })

    return {"count": count}


@router.put("/messages/read/{email}")
async def mark_read(email: str):

    await db.messages.update_many(
        {"receiver": email, "read": False},
        {"$set": {"read": True}}
    )

    return {"msg": "updated"}


@router.get("/conversations/{email}")
async def get_conversations(email: str):

    pipeline = [
        {
            "$match": {
                "$or": [{"sender": email}, {"receiver": email}]
            }
        },
        {"$sort": {"created_at": -1}},
        {
            "$group": {
                "_id": {
                    "product_id": "$product_id",
                    "buyer": {
                        "$cond": [
                            {"$ne": ["$sender", email]},
                            "$sender",
                            "$receiver"
                        ]
                    }
                },
                "last_message": {"$first": "$text"},
                "last_message_time": {"$first": "$created_at"},
                "seller": {"$first": "$receiver"},
                "buyer": {
                    "$first": {
                        "$cond": [
                            {"$ne": ["$sender", email]},
                            "$sender",
                            "$receiver"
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
                                    {"$eq": ["$read", False]}
                                ]
                            },
                            1,
                            0
                        ]
                    }
                }
            }
        },
        {"$sort": {"last_message_time": -1}}
    ]

    convs = await db.messages.aggregate(pipeline).to_list(50)

    result = []
    for c in convs:
        # ensure seller is always the non-current-user side if user is buyer
        buyer = c["_id"]["buyer"]
        seller = email if buyer != email else c["seller"]

        result.append({
            "product_id": c["product_id"],
            "seller": seller,
            "buyer": buyer,
            "last_message": c["last_message"],
            "last_message_time": c["last_message_time"].isoformat() if c["last_message_time"] else None,
            "unread_count": c["unread_count"]
        })

    return result