from fastapi import APIRouter
from database import db
from typing import Any
from pydantic import BaseModel

router = APIRouter()

class Product(BaseModel):
    id: Any
    class Config:
        extra = "allow"          # accepts any extra fields like name, price, image etc.

@router.post("/cart/{user_email}")
async def add_to_cart(user_email: str, product: Product):
    await db.carts.update_one(
        {"user_email": user_email},
        {"$addToSet": {"items": product.dict()}},
        upsert=True
    )
    return {"msg": "Added to cart"}

@router.get("/cart/{user_email}")
async def get_cart(user_email: str):
    cart = await db.carts.find_one({"user_email": user_email})
    return cart["items"] if cart else []

@router.delete("/cart/{user_email}/{product_id}")
async def remove_from_cart(user_email: str, product_id: str):
    await db.carts.update_one(
        {"user_email": user_email},
        {"$pull": {"items": {"id": product_id}}}
    )
    return {"msg": "Removed from cart"}

@router.delete("/cart/{user_email}/all")
async def clear_cart(user_email: str):
    await db.carts.update_one(
        {"user_email": user_email},
        {"$set": {"items": []}}
    )
    return {"msg": "Cart cleared"}