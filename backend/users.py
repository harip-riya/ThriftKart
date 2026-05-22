from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()


# GET SELLER DETAILS (used in ProductDetail to show badge)
@router.get("/users/{seller_id}")
async def get_user(seller_id: str):
    user = await db.users.find_one({"email": seller_id})
    if not user:
        return {"error": "User not found"}

    created_at = user.get("created_at")
    return {
        "id": str(user["_id"]),
        "name": user.get("name", ""),
        "email": user.get("email", ""),
        "trust_score": user.get("trust_score", 0),
        "untrusty_score": user.get("untrusty_score", 0),
        "warning_count": user.get("warning_count", 0),
        "trusted_badge": user.get("trusted_badge", False),
        "is_banned": user.get("is_banned", False),
        "pending_action": user.get("pending_action", None),
        "avatar_url": user.get("avatar_url", ""),
        "bio": user.get("bio", ""),
        "location": user.get("location", ""),
        "store_name": user.get("store_name", ""),
        "created_at": created_at.isoformat() if hasattr(created_at, "isoformat") else str(created_at or ""),
    }


# SUBMIT SELLER REVIEW (called from Orders.jsx after buyer marks received)
@router.post("/orders/{order_id}/review")
async def submit_review(order_id: str, data: dict):
    order = await db.orders.find_one({"_id": ObjectId(order_id)})

    if not order:
        return {"error": "Order not found"}

    if order.get("reviewed"):
        return {"error": "Review already submitted"}

    # Must be fully delivered before reviewing
    if not order.get("order_received") and order.get("status") != "delivered":
        return {"error": "You can only review after marking the order as received"}

    buyer_email = data.get("buyer_email")
    if buyer_email != order.get("buyer_email"):
        return {"error": "Unauthorized"}

    seller_email = order.get("seller_email")
    seller = await db.users.find_one({"email": seller_email})

    if not seller:
        return {"error": "Seller not found"}

    # Require both rating and review text
    rating = data.get("rating")
    review_text = data.get("review_text", "").strip()
    is_trustworthy = data.get("is_trustworthy")  # True = trustworthy, False = untrustworthy

    if not rating or not review_text:
        return {"error": "Rating and review text are required"}

    if is_trustworthy is None:
        return {"error": "Please select Trustworthy or Untrustworthy"}

    # Initialize seller stats if missing
    if "trust_score" not in seller:
        await db.users.update_one(
            {"email": seller_email},
            {"$set": {
                "trust_score": 0,
                "untrusty_score": 0,
                "warning_count": 0,
                "trusted_badge": False,
                "is_banned": False,
                "pending_action": None,
            }}
        )
        seller = await db.users.find_one({"email": seller_email})

    # SAVE REVIEW to seller_reviews collection
    await db.seller_reviews.insert_one({
        "order_id": order_id,
        "seller_email": seller_email,
        "buyer_email": buyer_email,
        "rating": rating,
        "review_text": review_text,
        "is_trustworthy": is_trustworthy,
        "image_url": data.get("image_url", ""),
        "created_at": datetime.now().strftime("%d %b %Y"),
    })

    # UPDATE SELLER STATS based on vote
    trust_score = seller.get("trust_score", 0)
    untrusty_score = seller.get("untrusty_score", 0)
    warning_count = seller.get("warning_count", 0)
    pending_action = seller.get("pending_action", None)
    trusted_badge = seller.get("trusted_badge", False)
    is_banned = seller.get("is_banned", False)

    if is_trustworthy:
        trust_score += 1
        # Once 5 trustworthy votes and no existing badge — request admin approval for badge
        if trust_score >= 5 and not trusted_badge and pending_action != "badge":
            pending_action = "badge"

    else:
        untrusty_score += 1
        # Every 3 untrustworthy votes → request admin to warn (if not already pending ban/warn)
        if untrusty_score % 3 == 0 and not is_banned and pending_action not in ("warn", "ban"):
            pending_action = "warn"
        # Every 9 untrustworthy votes → request admin to ban
        if untrusty_score % 9 == 0 and not is_banned:
            pending_action = "ban"

    await db.users.update_one(
        {"email": seller_email},
        {"$set": {
            "trust_score": trust_score,
            "untrusty_score": untrusty_score,
            "warning_count": warning_count,
            "pending_action": pending_action,
            "is_banned": is_banned,
        }}
    )

    # Log to logs collection
    buyer = await db.users.find_one({"email": buyer_email})
    buyer_name = buyer["name"] if buyer else buyer_email
    vote_label = "trustworthy ✅" if is_trustworthy else "untrustworthy ⚠️"
    seller_name = seller.get("name", seller_email)
    await db.logs.insert_one({
        "message": f"⭐ {buyer_name} reviewed seller '{seller_name}' as {vote_label} (rating: {rating}/5)",
        "created_at": datetime.utcnow()
    })

    # MARK ORDER REVIEWED
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"reviewed": True}}
    )

    return {"msg": "Review submitted"}