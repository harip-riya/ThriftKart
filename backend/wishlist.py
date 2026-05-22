from fastapi import APIRouter
from database import db
from pydantic import BaseModel
from typing import Any

router = APIRouter()

class Product(BaseModel):
    id: Any
    class Config:
        extra = "allow"

@router.post("/wishlist/{user_email}")
async def add_to_wishlist(user_email: str, product: Product):
    product_data = product.dict()
    product_id = str(product_data["id"])  # normalize to string

    # Remove existing entry with same id (avoid duplicates)
    await db.wishlists.update_one(
        {"user_email": user_email},
        {"$pull": {"items": {"id": product_id}}},
        upsert=True
    )

    # Now add the fresh product data
    await db.wishlists.update_one(
        {"user_email": user_email},
        {"$push": {"items": {**product_data, "id": product_id}}},
        upsert=True
    )

    return {"msg": "Added to wishlist"}

@router.get("/wishlist/{user_email}")
async def get_wishlist(user_email: str):
    wishlist = await db.wishlists.find_one({"user_email": user_email})
    return wishlist["items"] if wishlist else []

@router.delete("/wishlist/{user_email}/{product_id}")
async def remove_from_wishlist(user_email: str, product_id: str):
    await db.wishlists.update_one(
        {"user_email": user_email},
        {"$pull": {"items": {"id": product_id}}}  # now matches normalized string id
    )
    return {"msg": "Removed from wishlist"}