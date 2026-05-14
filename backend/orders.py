from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()


# PLACE ORDER
@router.post("/orders")
async def place_order(data: dict):
    order = {
        "buyer_email": data["buyer_email"],
        "seller_email": data["seller_email"],
        "product_id": data["product_id"],
        "product_title": data["product_title"],
        "amount": data["amount"],
        "method": data["method"],
        "status": "placed",
        "order_sent": False,
        "payment_received": False,
        "order_received": False,
        "reviewed": False,
        "created_at": datetime.now().isoformat()
    }
    result = await db.orders.insert_one(order)
    order["_id"] = str(result.inserted_id)
    return order


# GET BUYER ORDERS
@router.get("/orders/{email}")
async def get_orders(email: str):
    orders = await db.orders.find({"buyer_email": email}).to_list(100)
    for o in orders:
        o["_id"] = str(o["_id"])
    return orders


# GET SELLER ORDERS
@router.get("/seller-orders/{email}")
async def get_seller_orders(email: str):
    orders = await db.orders.find({"seller_email": email}).to_list(100)
    for o in orders:
        o["_id"] = str(o["_id"])
    return orders


# SELLER: MARK ORDER SENT + PAYMENT RECEIVED
# Replaces old /ship endpoint — now tracks two checkboxes separately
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

    # Auto-advance status to "shipped" once seller marks both checkboxes
    order_sent = data.get("order_sent", order.get("order_sent", False))
    payment_received = data.get("payment_received", order.get("payment_received", False))

    if order_sent and payment_received:
        update_fields["status"] = "shipped"

    if update_fields:
        await db.orders.update_one(
            {"_id": ObjectId(order_id)},
            {"$set": update_fields}
        )

    updated = await db.orders.find_one({"_id": ObjectId(order_id)})
    updated["_id"] = str(updated["_id"])
    return updated


# BUYER: MARK ORDER RECEIVED
@router.put("/orders/{order_id}/deliver")
async def deliver_order(order_id: str):
    order = await db.orders.find_one({"_id": ObjectId(order_id)})
    if not order:
        return {"error": "Order not found"}

    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"order_received": True, "status": "delivered"}}
    )
    return {"msg": "Order marked as received"}


# GET REVIEWS FOR A SELLER (shown on ProductDetail)
@router.get("/reviews/{seller_email}")
async def get_seller_reviews(seller_email: str):
    reviews = await db.seller_reviews.find(
        {"seller_email": seller_email}
    ).sort("created_at", -1).to_list(50)

    result = []
    for r in reviews:
        # Fetch buyer name
        buyer = await db.users.find_one({"email": r["buyer_email"]})
        result.append({
            "id": str(r["_id"]),
            "user": buyer["name"] if buyer else r["buyer_email"],
            "rating": r.get("rating", 0),
            "comment": r.get("review_text", ""),
            "is_trustworthy": r.get("is_trustworthy", None),   # True / False / None
            "image_url": r.get("image_url", ""),
            "date": r.get("created_at", ""),
        })
    return result


# Keep old /ship route as alias for backwards compatibility
@router.put("/orders/{order_id}/ship")
async def ship_order_legacy(order_id: str):
    await db.orders.update_one(
        {"_id": ObjectId(order_id)},
        {"$set": {"status": "shipped", "order_sent": True, "payment_received": True}}
    )
    return {"msg": "Order shipped"}