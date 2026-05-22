import re
from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime, timedelta

router = APIRouter(prefix="/admin")

def fix_id(doc):
    doc["_id"] = str(doc["_id"])
    if "created_at" in doc and hasattr(doc["created_at"], "isoformat"):
        doc["created_at"] = doc["created_at"].isoformat() + "Z"
    return doc

async def add_log(message: str):
    await db.logs.insert_one({
        "message": message,
        "created_at": datetime.utcnow()
    })

# ── BOOTSTRAP ─────────────────────────────────────────────────────────
async def bootstrap_admin():
    existing = await db.users.find_one({"email": "admin@thriftkart.com"})
    if not existing:
        await db.users.insert_one({
            "name": "Admin",
            "email": "admin@thriftkart.com",
            "password": "admin123",
            "role": "admin",
            "phone": "",
            "created_at": datetime.utcnow()
        })
        print("[ThriftKart] Admin account created: admin@thriftkart.com / admin123")

# ── STATS ─────────────────────────────────────────────────────────────
@router.get("/stats")
async def get_stats():
    flagged_count = await db.products.count_documents({
        "verification.flagged": True,
        "verification.admin_action": None
    })
    return {
        "total_users":     await db.users.count_documents({"role": {"$ne": "admin"}}),
        "total_sellers":   await db.users.count_documents({"trust_score": {"$exists": True}}),
        "total_products":  await db.products.count_documents({}),
        "total_banned":    await db.users.count_documents({"is_banned": True}),
        "total_reported":  await db.users.count_documents({"untrusty_score": {"$gt": 0}}),
        "pending_actions": await db.users.count_documents({"pending_action": {"$ne": None}}),
        "flagged_listings": flagged_count,
    }

# ── NOTIFICATIONS SUMMARY (for header badge) ──────────────────────────
@router.get("/notifications/summary")
async def get_notification_summary():
    pending_actions = await db.users.count_documents({"pending_action": {"$in": ["badge", "warn", "ban"]}})
    flagged_listings = await db.products.count_documents({
        "verification.flagged": True,
        "verification.admin_action": None,
    })
    total = pending_actions + flagged_listings
    return {
        "total": total,
        "pending_actions": pending_actions,
        "flagged_listings": flagged_listings,
        "label": f"{total} item{'s' if total != 1 else ''} need{'s' if total == 1 else ''} attention" if total else "All clear",
    }

# ── LOGS ──────────────────────────────────────────────────────────────
@router.get("/logs")
async def get_logs():
    logs = await db.logs.find().sort("created_at", -1).to_list(50)
    return [fix_id(l) for l in logs]

# ── GROWTH 24H ────────────────────────────────────────────────────────
@router.get("/growth/24h")
async def get_growth_24h():
    now = datetime.utcnow()
    labels = []
    user_counts = []
    product_counts = []

    for h in range(23, -1, -1):
        bucket_start = now.replace(minute=0, second=0, microsecond=0) - timedelta(hours=h)
        bucket_end   = bucket_start + timedelta(hours=1)
        label = str(int(bucket_start.strftime("%H"))) + "h"
        u = await db.users.count_documents({
            "role": {"$ne": "admin"},
            "created_at": {"$gte": bucket_start, "$lt": bucket_end}
        })
        p = await db.products.count_documents({
            "created_at": {"$gte": bucket_start, "$lt": bucket_end}
        })
        labels.append(label)
        user_counts.append(u)
        product_counts.append(p)

    cutoff = now - timedelta(hours=24)
    sold_24h = await db.orders.count_documents({
        "created_at": {"$gte": cutoff},
        "status": {"$in": ["Placed", "Confirmed", "Shipped", "Delivered"]}
    })

    return {"labels": labels, "users": user_counts, "products": product_counts, "sold_24h": sold_24h}

# ── LIVE LOGIN STATS ──────────────────────────────────────────────────
@router.get("/logins/live")
async def get_live_logins():
    now = datetime.utcnow()
    since = now - timedelta(hours=24)

    login_logs = await db.logs.find({
        "created_at": {"$gte": since},
        "message": {"$regex": "logged in", "$options": "i"}
    }).sort("created_at", -1).to_list(200)

    total_24h = len(login_logs)

    unique_emails = set()
    for log in login_logs:
        msg = log.get("message", "")
        match = re.search(r"\(([^)]+@[^)]+)\)", msg)
        if match:
            unique_emails.add(match.group(1))

    return {
        "total_24h": total_24h,
        "unique_users": len(unique_emails),
    }

# ── USERS ─────────────────────────────────────────────────────────────
@router.get("/users")
async def get_all_users(search: str = ""):
    query = {"role": {"$ne": "admin"}}
    if search:
        query["$or"] = [
            {"name":  {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}},
        ]
    users = await db.users.find(query).to_list(200)
    return [fix_id(u) for u in users]

@router.put("/users/{user_id}/ban")
async def ban_user(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_banned": True, "pending_action": None}})
    await add_log(f"🚫 User '{user['name']}' was banned by admin")
    return {"msg": "Banned"}

@router.put("/users/{user_id}/unban")
async def unban_user(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_banned": False, "pending_action": None}})
    await add_log(f"✅ User '{user['name']}' was unbanned by admin")
    return {"msg": "Unbanned"}

@router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.delete_one({"_id": ObjectId(user_id)})
    await db.products.delete_many({"seller_id": str(user_id)})
    await add_log(f"🗑️ User '{user['name']}' was deleted along with their products")
    return {"msg": "Deleted"}

# ── PENDING ACTIONS ───────────────────────────────────────────────────
@router.get("/pending-actions")
async def get_pending_actions():
    sellers = await db.users.find({"pending_action": {"$in": ["badge", "warn", "ban"]}}).to_list(100)
    return [fix_id(s) for s in sellers]

@router.put("/users/{user_id}/approve-badge")
async def approve_badge(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user: return {"error": "User not found"}
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"trusted_badge": True, "pending_action": None}})
    await db.notifications.insert_one({
        "user_email": user["email"],
        "type": "badge_approved",
        "title": "🏅 Trusted Seller Badge Granted!",
        "message": "Congratulations! Admin has reviewed your activity and granted you the Trusted Seller badge. It will now appear on all your listings.",
        "read": False,
        "created_at": datetime.utcnow(),
    })
    await add_log(f"🏅 Trusted badge granted to seller '{user['name']}' by admin")
    return {"msg": "Badge granted"}

@router.put("/users/{user_id}/reject-badge")
async def reject_badge(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user: return {"error": "User not found"}
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"pending_action": None}})
    await db.notifications.insert_one({
        "user_email": user["email"],
        "type": "badge_rejected",
        "title": "❌ Trusted Seller Badge Not Approved",
        "message": "Your Trusted Seller badge request was reviewed but not approved at this time. Keep building positive reviews and you can reapply.",
        "read": False,
        "created_at": datetime.utcnow(),
    })
    await add_log(f"❌ Badge request rejected for seller '{user['name']}' by admin")
    return {"msg": "Badge request rejected"}

@router.put("/users/{user_id}/approve-warn")
async def approve_warn(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user: return {"error": "User not found"}
    new_warning_count = user.get("warning_count", 0) + 1
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"warning_count": new_warning_count, "pending_action": None}})
    await db.notifications.insert_one({
        "user_email": user["email"],
        "type": "warning_issued",
        "title": f"⚠️ Warning #{new_warning_count} Issued",
        "message": f"You have received warning #{new_warning_count} from ThriftKart admin due to untrustworthy reports from buyers. Further violations may result in a ban.",
        "read": False,
        "created_at": datetime.utcnow(),
    })
    await add_log(f"⚠️ Warning #{new_warning_count} issued to seller '{user['name']}' by admin")
    return {"msg": "Warning issued", "warning_count": new_warning_count}

@router.put("/users/{user_id}/approve-ban")
async def approve_ban(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user: return {"error": "User not found"}
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_banned": True, "pending_action": None}})
    await db.notifications.insert_one({
        "user_email": user["email"],
        "type": "warning_issued",
        "title": "🚫 Account Banned",
        "message": "Your ThriftKart seller account has been banned due to repeated untrustworthy reports. Contact support if you believe this is a mistake.",
        "read": False,
        "created_at": datetime.utcnow(),
    })
    await add_log(f"🚫 Seller '{user['name']}' banned after review threshold reached")
    return {"msg": "Seller banned"}

@router.put("/users/{user_id}/dismiss-action")
async def dismiss_action(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user: return {"error": "User not found"}
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"pending_action": None}})
    await add_log(f"🔕 Pending action dismissed for seller '{user['name']}' by admin")
    return {"msg": "Action dismissed"}

# ── PRODUCTS ──────────────────────────────────────────────────────────
@router.get("/products")
async def get_all_products(search: str = "", category: str = ""):
    query = {}
    if search: query["title"] = {"$regex": search, "$options": "i"}
    if category: query["category"] = category
    products = await db.products.find(query).to_list(200)
    return [fix_id(p) for p in products]

@router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    await db.products.delete_one({"_id": ObjectId(product_id)})
    await add_log(f"🗑️ Product '{product['title']}' was removed by admin")
    return {"msg": "Deleted"}

# ── REPORTS ───────────────────────────────────────────────────────────
@router.post("/users/{user_id}/report")
async def report_seller(user_id: str):
    # Increment untrusty_score (consistent with trust system everywhere)
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$inc": {"untrusty_score": 1}})
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    score = user.get("untrusty_score", 0)

    # Auto-ban threshold
    if score >= 5:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_banned": True, "pending_action": None}})
        await add_log(f"⚠️ User '{user['name']}' was auto-banned (untrusty score: {score})")
        return {"msg": "Auto-banned", "untrusty_score": score}

    await add_log(f"🚩 User '{user['name']}' was reported (untrusty score: {score})")
    return {"msg": "Reported", "untrusty_score": score}

@router.get("/reports")
async def get_reported_sellers():
    users = await db.users.find({"untrusty_score": {"$gt": 0}}).sort("untrusty_score", -1).to_list(100)
    return [fix_id(u) for u in users]

@router.put("/users/{user_id}/clear-reports")
async def clear_reports(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"untrusty_score": 0, "is_banned": False, "pending_action": None}}
    )
    await add_log(f"🔄 Reports cleared for user '{user['name']}' by admin")
    return {"msg": "Reports cleared"}

# ── VERIFICATION FLAGS (GST Bill Check) ───────────────────────────────
@router.get("/verification-flags")
async def get_verification_flags():
    products = await db.products.find({
        "verification.flagged": True,
        "verification.admin_action": None,
    }).sort("verification.verified_at", -1).to_list(200)

    result = []
    for p in products:
        p["_id"] = str(p["_id"])
        seller = await db.users.find_one({"email": p.get("seller_id", "")})
        p["seller_info"] = {
            "name": seller["name"] if seller else p.get("seller", "Unknown"),
            "email": p.get("seller_id", ""),
            "_id": str(seller["_id"]) if seller else None,
        }
        result.append(p)
    return result

@router.put("/verification/{product_id}/approve")
async def approve_listing(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    if not product: return {"error": "Product not found"}
    await db.products.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": {
            "verification.admin_action": "approved",
            "verification.admin_note": "Approved by admin — condition accepted as-is.",
        }}
    )
    await add_log(f"✅ Listing '{product['title']}' condition approved by admin")
    return {"msg": "Approved"}

@router.put("/verification/{product_id}/change-condition")
async def change_condition(product_id: str, new_condition: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    if not product: return {"error": "Product not found"}
    old_condition = product.get("condition", "")
    await db.products.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": {
            "condition": new_condition,
            "verification.admin_action": "condition_changed",
            "verification.admin_note": f"Condition changed from '{old_condition}' to '{new_condition}' by admin.",
        }}
    )
    await add_log(f"✏️ Listing '{product['title']}': condition changed from '{old_condition}' to '{new_condition}' by admin")
    return {"msg": "Condition updated", "new_condition": new_condition}

@router.delete("/verification/{product_id}/remove")
async def remove_flagged_listing(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    if not product: return {"error": "Product not found"}
    await db.products.delete_one({"_id": ObjectId(product_id)})
    await add_log(f"🗑️ Flagged listing '{product['title']}' removed by admin after bill verification failure")
    return {"msg": "Listing removed"}

@router.post("/verification/{product_id}/warn-seller")
async def warn_seller(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    if not product: return {"error": "Product not found"}

    seller_email = product.get("seller_id", "")
    seller = await db.users.find_one({"email": seller_email})
    if not seller: return {"error": "Seller not found"}

    new_warning_count = seller.get("warning_count", 0) + 1

    await db.users.update_one(
        {"_id": seller["_id"]},
        {"$set": {"warning_count": new_warning_count}}
    )
    await db.products.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": {
            "verification.admin_action": "warned",
            "verification.admin_note": f"Warning issued to seller. Warning #{new_warning_count}.",
        }}
    )
    await db.notifications.insert_one({
        "user_email": seller_email,
        "type": "condition_warning",
        "title": "⚠️ Listing Condition Warning",
        "message": (
            f"Your listing \"{product['title']}\" has been flagged by our verification system. "
            f"Reason: {product.get('verification', {}).get('reason', 'Condition does not match product age.')} "
            f"Please review and update your listing honestly. Repeated violations may result in a ban. "
            f"(Warning #{new_warning_count})"
        ),
        "product_id": str(product_id),
        "read": False,
        "created_at": datetime.utcnow(),
    })
    await add_log(
        f"⚠️ Warning #{new_warning_count} sent to seller '{seller['name']}' "
        f"for listing '{product['title']}' (condition mismatch)"
    )
    return {"msg": "Warning sent", "warning_count": new_warning_count}

# ── SELLER NOTIFICATIONS ──────────────────────────────────────────────
@router.get("/notifications/{seller_email}")
async def get_seller_notifications(seller_email: str):
    notes = await db.notifications.find(
        {"user_email": seller_email}
    ).sort("created_at", -1).to_list(50)
    return [fix_id(n) for n in notes]

@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    await db.notifications.update_one(
        {"_id": ObjectId(notification_id)},
        {"$set": {"read": True}}
    )
    return {"msg": "Marked as read"}

@router.get("/user-notifications/{email}")
async def get_user_notifications(email: str):
    """Return all app notifications for a user (offers, alerts, warnings, badges)."""
    notes = await db.notifications.find(
        {"user_email": email}
    ).sort("created_at", -1).to_list(100)
    return [fix_id(n) for n in notes]