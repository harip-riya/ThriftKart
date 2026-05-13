from fastapi import APIRouter
from database import db
from pydantic import BaseModel
from typing import Any, List, Optional
from datetime import datetime
from bson import ObjectId

router = APIRouter()

# ── HELPERS ─────────────────────────────────────────────────────────

def fix_id(doc):
    doc["_id"] = str(doc["_id"])
    return doc

# Thresholds
WARN_THRESHOLD = 3
BAN_THRESHOLD = 5
TRUST_BADGE_THRESHOLD = 10

# ── MODELS ──────────────────────────────────────────────────────────

class OrderItem(BaseModel):
    id: str
    title: str
    price: float
    condition: Optional[str] = ""
    seller_id: str          # REQUIRED — must be passed from frontend

class PlaceOrderRequest(BaseModel):
    items: List[OrderItem]
    total: float
    method: str
    buyer_email: str

class ReviewRequest(BaseModel):
    buyer_email: str
    rating: int             # 1–5
    review_text: str
    is_untrusty_vote: bool

# ── PLACE ORDER ─────────────────────────────────────────────────────

@router.post("/orders")
async def place_order(req: PlaceOrderRequest):
    """
    Creates one order document per cart item so each can be
    delivered + reviewed independently.
    """
    buyer = await db.users.find_one({"email": req.buyer_email})
    if not buyer:
        return {"error": "Buyer not found"}

    placed_orders = []
    for item in req.items:
        order = {
            "buyer_id": str(buyer["_id"]),
            "buyer_email": req.buyer_email,
            "seller_id": item.seller_id,
            "product_id": item.id,
            "product_title": item.title,
            "amount": item.price,
            "method": req.method,
            "status": "pending",
            "reviewed": False,
            "created_at": datetime.utcnow(),
        }
        result = await db.orders.insert_one(order)
        placed_orders.append(str(result.inserted_id))

    # Clear cart
    await db.carts.delete_many({"user_email": req.buyer_email})

    return {
        "msg": "Orders placed successfully",
        "order_ids": placed_orders,
        "total": req.total,
        "method": req.method,
        "status": "Placed",
    }

# ── GET ORDERS FOR A USER ────────────────────────────────────────────

@router.get("/orders/{user_email}")
async def get_orders(user_email: str):
    """Returns all orders where user is buyer, newest first."""
    orders = await db.orders.find(
        {"buyer_email": user_email}
    ).sort("created_at", -1).to_list(100)
    return [fix_id(o) for o in orders]

# ── MARK AS DELIVERED ────────────────────────────────────────────────

@router.put("/orders/{order_id}/deliver")
async def mark_delivered(order_id: str):
    """
    Dummy 'Mark as Delivered' — called by buyer for demo.
    Unlocks the review button on the frontend.
    """
    result = await db.orders.update_one(
        {"_id": ObjectId(order_id), "status": "pending"},
        {"$set": {"status": "delivered", "delivered_at": datetime.utcnow()}}
    )
    if result.matched_count == 0:
        return {"error": "Order not found or already delivered"}
    return {"msg": "Marked as delivered"}

# ── SUBMIT REVIEW ────────────────────────────────────────────────────

@router.post("/orders/{order_id}/review")
async def submit_review(order_id: str, req: ReviewRequest):
    """
    Submit a review for the seller of a specific order.
    Guards: order must be delivered, buyer must match,
    no duplicate review for same (buyer, seller) pair.
    """
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    if not order:
        return {"error": "Order not found"}
    if order["status"] != "delivered":
        return {"error": "Order not delivered yet"}
    if order["buyer_email"] != req.buyer_email:
        return {"error": "Unauthorized"}
    if order.get("reviewed"):
        return {"error": "Already reviewed"}

    seller_id = order["seller_id"]
    buyer = await db.users.find_one({"email": req.buyer_email})
    buyer_id = str(buyer["_id"]) if buyer else req.buyer_email

    # Duplicate check — one review per (buyer, seller)
    existing = await db.seller_reviews.find_one({
        "buyer_email": req.buyer_email,
        "seller_id": seller_id
    })
    if existing:
        return {"error": "You have already reviewed this seller"}

    if not (1 <= req.rating <= 5):
        return {"error": "Rating must be between 1 and 5"}

    # Insert review
    review = {
        "seller_id": seller_id,
        "buyer_email": req.buyer_email,
        "buyer_id": buyer_id,
        "order_id": order_id,
        "rating": req.rating,
        "review_text": req.review_text.strip(),
        "is_untrusty_vote": req.is_untrusty_vote,
        "created_at": datetime.utcnow(),
    }
    await db.seller_reviews.insert_one(review)

    # Mark order as reviewed
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"reviewed": True}}
    )

    # Update seller trust scores + check badge/ban
    await update_trust_scores(seller_id, req.is_untrusty_vote)

    return {"msg": "Review submitted successfully"}

# ── TRUST SCORE LOGIC ────────────────────────────────────────────────

async def update_trust_scores(seller_id: str, is_untrusty_vote: bool):
    query = {"_id": ObjectId(seller_id)} if ObjectId.is_valid(seller_id) \
        else {"email": seller_id}

    if is_untrusty_vote:
        await db.users.update_one(query, {"$inc": {"untrusty_score": 1, "warning_count": 1}})
    else:
        await db.users.update_one(query, {"$inc": {"trust_score": 1}})

    seller = await db.users.find_one(query)
    if seller:
        await check_badge_or_ban(seller)

async def check_badge_or_ban(seller: dict):
    sid = seller["_id"]
    untrusty = seller.get("untrusty_score", 0)
    trust = seller.get("trust_score", 0)

    if untrusty >= BAN_THRESHOLD:
        await db.users.update_one({"_id": sid},
            {"$set": {"is_banned": True, "trusted_badge": False}})
        return

    if untrusty >= WARN_THRESHOLD:
        await db.users.update_one({"_id": sid}, {"$set": {"is_warned": True}})

    if trust >= TRUST_BADGE_THRESHOLD and untrusty <= 1:
        await db.users.update_one({"_id": sid}, {"$set": {"trusted_badge": True}})

# ── GET SELLER REVIEWS (for profile page) ───────────────────────────

@router.get("/reviews/{seller_id}")
async def get_seller_reviews(seller_id: str):
    reviews = await db.seller_reviews.find(
        {"seller_id": seller_id}
    ).sort("created_at", -1).to_list(100)
    return [fix_id(r) for r in reviews]