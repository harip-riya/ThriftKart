from fastapi import APIRouter, Query
from database import db
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/reviews", tags=["Reviews"])


# ── GET reviews for a seller ──────────────────────────────────────────────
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


# ── POST submit a review ──────────────────────────────────────────────────
@router.post("/")
async def submit_review(data: dict):
    review = {
        "order_id":       data.get("order_id"),
        "buyer_email":    data["buyer_email"],
        "seller_email":   data["seller_email"],
        "rating":         data.get("rating", 0),
        "review_text":    data.get("review_text", ""),
        "is_trustworthy": data.get("is_trustworthy", None),  # True / False / None
        "created_at":     datetime.utcnow().isoformat(),
    }
    result = await db.seller_reviews.insert_one(review)

    # Mark the order as reviewed
    order_id = data.get("order_id")
    if order_id:
        try:
            await db.orders.update_one(
                {"_id": ObjectId(order_id)},
                {"$set": {"reviewed": True}}
            )
        except Exception:
            pass  # non-critical

    # Update seller trust / untrusty score
    seller_email = data.get("seller_email")
    is_trustworthy = data.get("is_trustworthy")

    if seller_email and is_trustworthy is not None:
        score_field = "trust_score" if is_trustworthy else "untrusty_score"
        await db.users.update_one(
            {"email": seller_email},
            {"$inc": {score_field: 1}}
        )

        # Check thresholds and set pending_action for admin review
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

    review["id"] = str(result.inserted_id)
    return review