from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from bson import ObjectId
from database import db

from notifications_helper import push_notification, _utcnow_iso

router = APIRouter()


# ── OFFERS ────────────────────────────────────────────────────────────────────

class OfferIn(BaseModel):
    product_id:    str
    product_title: str
    seller_id:     str        # seller's email
    buyer_email:   str
    buyer_name:    str
    amount:        int
    listed_price:  int = 0


@router.post("/offers")
async def create_offer(offer: OfferIn):
    doc = offer.dict()
    doc["created_at"] = _utcnow_iso()
    doc["status"]     = "pending"
    result = await db.offers.insert_one(doc)

    price_note = f" (listed at ₹{offer.listed_price:,})" if offer.listed_price else ""

    # Notify SELLER — new offer on their listing
    await push_notification(
        user_email = offer.seller_id,
        notif_type = "offer_received",
        title      = "💰 New Offer Received",
        message    = (
            f"{offer.buyer_name} offered ₹{offer.amount:,} on your listing "
            f'"{offer.product_title}"{price_note}. Open the listing to accept or decline.'
        ),
        product_id = offer.product_id,
    )

    return {"msg": "Offer sent", "offer_id": str(result.inserted_id)}


# ── RESPOND TO OFFER ──────────────────────────────────────────────────────────

class OfferResponse(BaseModel):
    status:       str   # "accepted" | "declined"
    seller_email: str


@router.patch("/offers/{offer_id}/respond")
async def respond_to_offer(offer_id: str, body: OfferResponse):
    offer = await db.offers.find_one({"_id": ObjectId(offer_id)})
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.get("seller_id") != body.seller_email:
        raise HTTPException(status_code=403, detail="Not your offer")

    new_status = body.status.lower()
    await db.offers.update_one(
        {"_id": ObjectId(offer_id)},
        {"$set": {"status": new_status, "responded_at": _utcnow_iso()}},
    )

    if new_status == "accepted":
        notif_type = "offer_accepted"
        title      = "✅ Offer Accepted!"
        message    = (
            f'Your offer of ₹{offer["amount"]:,} on "{offer["product_title"]}" was accepted! '
            "Tap to proceed to checkout at your offer price."
        )
    else:
        notif_type = "offer_declined"
        title      = "❌ Offer Declined"
        message    = (
            f'Your offer of ₹{offer["amount"]:,} on "{offer["product_title"]}" was declined. '
            "You can still buy it at the listed price."
        )

    # Notify BUYER — outcome of their offer
    await push_notification(
        user_email = offer["buyer_email"],
        notif_type = notif_type,
        title      = title,
        message    = message,
        product_id = offer["product_id"],
        extra      = {"offer_amount": offer["amount"]},
    )

    return {"msg": f"Offer {new_status}"}


# ── PRICE ALERTS ──────────────────────────────────────────────────────────────

class PriceAlertIn(BaseModel):
    product_id:    str
    product_title: str
    seller_id:     str
    buyer_email:   str
    buyer_name:    str
    price:         int


@router.post("/price-alerts")
async def create_price_alert(alert: PriceAlertIn):
    await db.price_alerts.update_one(
        {"product_id": alert.product_id, "buyer_email": alert.buyer_email},
        {"$set": {**alert.dict(), "created_at": _utcnow_iso(), "active": True}},
        upsert=True,
    )

    await push_notification(
        user_email = alert.seller_id,
        notif_type = "price_alert",
        title      = "🔔 Someone Is Watching Your Price",
        message    = (
            f"{alert.buyer_name} set a price alert on your listing "
            f'"{alert.product_title}" (₹{alert.price:,}). '
            "Lowering the price may help close the sale faster."
        ),
        product_id = alert.product_id,
    )

    return {"msg": "Price alert created"}


@router.delete("/price-alerts/{product_id}")
async def delete_price_alert(product_id: str, buyer_email: str):
    await db.price_alerts.delete_one(
        {"product_id": product_id, "buyer_email": buyer_email}
    )
    return {"msg": "Price alert removed"}


# ── USER NOTIFICATIONS ────────────────────────────────────────────────────────

@router.get("/user-notifications/{email}")
async def get_user_notifications(email: str):
    notes = await db.notifications.find(
        {"user_email": email}
    ).sort("created_at", -1).to_list(100)
    for n in notes:
        n["id"] = str(n["_id"])
        del n["_id"]
        # If created_at is still a datetime object (old records), convert it
        if hasattr(n.get("created_at"), "strftime"):
            n["created_at"] = n["created_at"].strftime("%Y-%m-%dT%H:%M:%SZ")
    return notes


@router.get("/user-notifications/{email}/unread-count")
async def get_unread_notif_count(email: str):
    count = await db.notifications.count_documents(
        {"user_email": email, "read": False}
    )
    return {"count": count}


# ── RECENTLY VIEWED ───────────────────────────────────────────────────────────

class RecentlyViewedIn(BaseModel):
    product_id: str
    title:      str
    price:      float
    image_url:  str = ""
    location:   str = ""
    img:        str = ""


@router.post("/recently-viewed/{email}")
async def add_recently_viewed(email: str, item: RecentlyViewedIn):
    await db.recently_viewed.delete_one(
        {"user_email": email, "product_id": item.product_id}
    )
    await db.recently_viewed.insert_one({
        "user_email": email,
        **item.dict(),
        "viewed_at":  _utcnow_iso(),
    })
    docs = await db.recently_viewed.find(
        {"user_email": email}
    ).sort("viewed_at", -1).to_list(100)
    if len(docs) > 10:
        old_ids = [d["_id"] for d in docs[10:]]
        await db.recently_viewed.delete_many({"_id": {"$in": old_ids}})
    return {"msg": "saved"}


@router.get("/recently-viewed/{email}")
async def get_recently_viewed(email: str):
    docs = await db.recently_viewed.find(
        {"user_email": email}
    ).sort("viewed_at", -1).to_list(10)
    for d in docs:
        d["id"] = d.get("product_id", str(d["_id"]))
        del d["_id"]
        if hasattr(d.get("viewed_at"), "strftime"):
            d["viewed_at"] = d["viewed_at"].strftime("%Y-%m-%dT%H:%M:%SZ")
    return docs


# ── PRICE ALERTS — list for a user ───────────────────────────────────────────

@router.get("/price-alerts/user/{email}")
async def get_user_price_alerts(email: str):
    docs = await db.price_alerts.find(
        {"buyer_email": email, "active": True}
    ).to_list(100)
    for d in docs:
        d["id"] = d.get("product_id", str(d["_id"]))
        del d["_id"]
        if hasattr(d.get("created_at"), "strftime"):
            d["created_at"] = d["created_at"].strftime("%Y-%m-%dT%H:%M:%SZ")
    return docs


# ── OFFERS — list for a user ──────────────────────────────────────────────────

@router.get("/offers/user/{email}")
async def get_user_offers(email: str):
    docs = await db.offers.find({
        "$or": [{"buyer_email": email}, {"seller_id": email}]
    }).sort("created_at", -1).to_list(100)
    for d in docs:
        d["id"] = str(d["_id"])
        del d["_id"]
        if hasattr(d.get("created_at"), "strftime"):
            d["created_at"] = d["created_at"].strftime("%Y-%m-%dT%H:%M:%SZ")
    return docs