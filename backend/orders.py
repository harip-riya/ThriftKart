from fastapi import APIRouter
from database import db
from pydantic import BaseModel
from typing import Any, List

router = APIRouter()

class Order(BaseModel):
    id: Any
    items: List[Any]
    total: Any
    method: str
    status: str
    date: str

@router.post("/orders/{user_email}")
async def place_order(user_email: str, order: Order):
    await db.orders.update_one(
        {"user_email": user_email},
        {"$push": {"orders": order.dict()}},
        upsert=True
    )
    return {"msg": "Order placed"}

@router.get("/orders/{user_email}")
async def get_orders(user_email: str):
    doc = await db.orders.find_one({"user_email": user_email})
    return doc["orders"] if doc else []