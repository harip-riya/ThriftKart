from fastapi import APIRouter, Query
from database import db
from bson import ObjectId
from datetime import datetime, timezone

from notifications_helper import push_notification, _utcnow_iso

router = APIRouter(prefix="/reviews", tags=["Reviews"])


# ── GET reviews for a seller ──────────────────────────────────────────────────
@router.get("/")
async def get_reviews(seller_email: str = Query(None)):
    if not seller_email:
        return {"error": "Missing seller_email query parameter"}
    reviews = await db.seller_reviews.find(
        {"seller_email": seller_email}
    ).sort("_id", -1).to_list(100)
    for r in reviews:
        r["id"] = str(r["_id"])
        del r["_id"]
    return reviews


@router.get("/{review_id}")
async def get_review(review_id: str):
    review = await db.seller_reviews.find_one({"_id": ObjectId(review_id)})
    if not review:
        return {"error": "Review not found"}
    review["id"] = str(review["_id"])
    del review["_id"]
    return review


# ── POST submit a review ──────────────────────────────────────────────────────
@router.post("/")
async def submit_review(data: dict):
    review = {
        "order_id":       data.get("order_id"),
        "buyer_email":    data["buyer_email"],
        "seller_email":   data["seller_email"],
        "rating":         data.get("rating", 0),
        "review_text":    data.get("review_text", ""),
        "is_trustworthy": data.get("is_trustworthy", None),
        "created_at":     _utcnow_iso(),
    }
    result = await db.seller_reviews.insert_one(review)

    # Mark order as reviewed
    order_id = data.get("order_id")
    if order_id:
        try:
            await db.orders.update_one(
                {"_id": ObjectId(order_id)},
                {"$set": {"reviewed": True}}
            )
        except Exception:
            pass

    # Update seller trust / untrusty score + admin thresholds
    seller_email   = data.get("seller_email")
    is_trustworthy = data.get("is_trustworthy")

    if seller_email and is_trustworthy is not None:
        score_field = "trust_score" if is_trustworthy else "untrusty_score"
        await db.users.update_one(
            {"email": seller_email},
            {"$inc": {score_field: 1}}
        )

        seller = await db.users.find_one({"email": seller_email})
        if seller and not seller.get("pending_action"):
            trusty   = seller.get("trust_score", 0)
            untrusty = seller.get("untrusty_score", 0)
            warnings = seller.get("warning_count", 0)

            if trusty >= 5 and not seller.get("trusted_badge"):
                await db.users.update_one(
                    {"email": seller_email},
                    {"$set": {"pending_action": "badge"}}
                )
            elif untrusty >= 6:
                await db.users.update_one(
                    {"email": seller_email},
                    {"$set": {"pending_action": "ban"}}
                )
            elif untrusty >= 3 and warnings < 1:
                await db.users.update_one(
                    {"email": seller_email},
                    {"$set": {"pending_action": "warn"}}
                )

    # Fetch product info for the notification message
    product_title = data.get("product_title", "your item")
    product_id    = data.get("product_id", "")
    buyer_name    = data.get("buyer_name") or data.get("buyer_email", "A buyer")
    rating        = data.get("rating", 0)
    review_text   = data.get("review_text", "")
    stars         = "⭐" * int(rating)

    # Notify SELLER — someone rated them
    await push_notification(
        user_email = seller_email,
        notif_type = "rating_submitted",
        title      = f"⭐ New Review — {rating}/5",
        message    = (
            f'{buyer_name} rated you {stars} for "{product_title}". '
            f'"{review_text[:80]}{"…" if len(review_text) > 80 else ""}"'
            if review_text
            else f'{buyer_name} rated you {stars} for "{product_title}".'
        ),
        product_id = product_id,
        order_id   = order_id or "",
    )

    # Notify BUYER — confirmation their review was posted
    await push_notification(
        user_email = data["buyer_email"],
        notif_type = "rating_submitted",
        title      = "✅ Review Submitted",
        message    = (
            f'Your {rating}-star review for "{product_title}" has been posted. '
            "Thank you for your feedback!"
        ),
        product_id = product_id,
        order_id   = order_id or "",
    )

    review["id"] = str(result.inserted_id)
    return review