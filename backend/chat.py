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
        {
            "receiver": email,
            "read": False
        },
        {
            "$set": {"read": True}
        }
    )

    return {"msg": "updated"}