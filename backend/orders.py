from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime, timezone

from notifications_helper import push_notification, _utcnow_iso

router = APIRouter()


# ── PLACE ORDER ───────────────────────────────────────────────────────────────
@router.post("/orders")
async def place_order(data: dict):
    order = {
        "buyer_email":      data["buyer_email"],
        "seller_email":     data["seller_email"],
        "product_id":       data["product_id"],
        "product_title":    data["product_title"],
        "amount":           data["amount"],
        "method":           data["method"],
        "status":           "placed",
        "order_sent":       False,
        "payment_received": False,
        "order_received":   False,
        "reviewed":         False,
        "created_at":       _utcnow_iso(),
    }
    result = await db.orders.insert_one(order)
    order_id = str(result.inserted_id)
    order["_id"] = order_id

    # Mark product as sold
    try:
        await db.products.update_one(
            {"_id": ObjectId(data["product_id"])},
            {"$set": {"status": "sold", "sold_at": _utcnow_iso()}}
        )
    except Exception:
        pass

    # Notify SELLER only when order is placed
    await push_notification(
        user_email  = data["seller_email"],
        notif_type  = "order_placed",
        title       = "🎉 New Order Received!",
        message     = (
            f'Someone ordered "{data["product_title"]}" for ₹{data["amount"]:,}. '
            "Go to your orders to confirm and dispatch."
        ),
        product_id  = data["product_id"],
        order_id    = order_id,
    )

    return order


# ── GET BUYER ORDERS ──────────────────────────────────────────────────────────
@router.get("/orders/{email}")
async def get_orders(email: str):
    orders = await db.orders.find({"buyer_email": email}).to_list(100)
    for o in orders:
        o["_id"] = str(o["_id"])
    return orders


# ── GET SELLER ORDERS ─────────────────────────────────────────────────────────
@router.get("/seller-orders/{email}")
async def get_seller_orders(email: str):
    orders = await db.orders.find({"seller_email": email}).to_list(100)
    for o in orders:
        o["_id"] = str(o["_id"])
    return orders


# ── SELLER: MARK ORDER SENT + PAYMENT RECEIVED ────────────────────────────────
@router.put("/orders/{order_id}/seller-update")
async def seller_update_order(order_id: str, data: dict):
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    if not order:
        return {"error": "Order not found"}

    update_fields = {}
    if "order_sent" in data:
        update_fields["order_sent"] = data["order_sent"]
    if "payment_received" in data:
        update_fields["payment_received"] = data["payment_received"]

    order_sent       = data.get("order_sent",       order.get("order_sent", False))
    payment_received = data.get("payment_received", order.get("payment_received", False))

    # Advance to "shipped" only once, when both checkboxes are ticked
    already_shipped = order.get("status") == "shipped"
    just_dispatched = order_sent and payment_received and not already_shipped

    if order_sent and payment_received:
        update_fields["status"] = "shipped"

    if update_fields:
        await db.orders.update_one(
            {"_id": ObjectId(order_id)},
            {"$set": update_fields}
        )

    # Notify BUYER when dispatched (fires only once)
    if just_dispatched:
        await push_notification(
            user_email = order["buyer_email"],
            notif_type = "order_dispatched",
            title      = "🚚 Your Order Is On Its Way!",
            message    = (
                f'"{order["product_title"]}" has been dispatched by the seller. '
                "Head to My Orders to track it."
            ),
            product_id = order.get("product_id", ""),
            order_id   = order_id,
        )

    updated = await db.orders.find_one({"_id": ObjectId(order_id)})
    updated["_id"] = str(updated["_id"])
    return updated


# ── BUYER: MARK ORDER RECEIVED ────────────────────────────────────────────────
@router.put("/orders/{order_id}/deliver")
async def deliver_order(order_id: str):
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    if not order:
        return {"error": "Order not found"}

    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"order_received": True, "status": "delivered"}}
    )

    # Notify BUYER
    await push_notification(
        user_email = order["buyer_email"],
        notif_type = "order_arrived",
        title      = "📦 Order Delivered!",
        message    = (
            f'Your item "{order["product_title"]}" has arrived! '
            "Don't forget to rate the seller."
        ),
        product_id = order.get("product_id", ""),
        order_id   = order_id,
    )

    # Notify SELLER
    await push_notification(
        user_email = order["seller_email"],
        notif_type = "order_arrived",
        title      = "📦 Item Delivered",
        message    = (
            f'"{order["product_title"]}" has been marked as delivered. '
            "Transaction complete!"
        ),
        product_id = order.get("product_id", ""),
        order_id   = order_id,
    )

    return {"msg": "Order marked as received"}


# ── GET REVIEWS FOR A SELLER (used by ProductDetail) ─────────────────────────
@router.get("/reviews/{seller_email}")
async def get_seller_reviews(seller_email: str):
    reviews = await db.seller_reviews.find(
        {"seller_email": seller_email}
    ).sort("created_at", -1).to_list(50)

    result = []
    for r in reviews:
        buyer = await db.users.find_one({"email": r["buyer_email"]})
        result.append({
            "id":             str(r["_id"]),
            "user":           buyer["name"] if buyer else r["buyer_email"],
            "rating":         r.get("rating", 0),
            "comment":        r.get("review_text", ""),
            "is_trustworthy": r.get("is_trustworthy", None),
            "image_url":      r.get("image_url", ""),
            "date":           r.get("created_at", ""),
        })
    return result


# ── LEGACY /ship alias ────────────────────────────────────────────────────────
@router.put("/orders/{order_id}/ship")
async def ship_order_legacy(order_id: str):
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": "shipped", "order_sent": True, "payment_received": True}}
    )
    return {"msg": "Order shipped"}