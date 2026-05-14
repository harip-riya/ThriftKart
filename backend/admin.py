from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/admin")

def fix_id(doc):
    doc["_id"] = str(doc["_id"])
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
    return {
        "total_users":    await db.users.count_documents({"role": {"$ne": "admin"}}),
        "total_sellers":  await db.users.count_documents({"trust_score": {"$exists": True}}),
        "total_products": await db.products.count_documents({}),
        "total_banned":   await db.users.count_documents({"is_banned": True}),
        "total_reported": await db.users.count_documents({"untrusty_score": {"$gt": 0}}),
        "pending_actions": await db.users.count_documents({"pending_action": {"$ne": None}}),
    }

# ── LOGS ──────────────────────────────────────────────────────────────
@router.get("/logs")
async def get_logs():
    logs = await db.logs.find().sort("created_at", -1).to_list(20)
    return [fix_id(l) for l in logs]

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
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_banned": True, "pending_action": None}}
    )
    await add_log(f"🚫 User '{user['name']}' was banned by admin")
    return {"msg": "Banned"}

@router.put("/users/{user_id}/unban")
async def unban_user(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_banned": False, "pending_action": None}}
    )
    await add_log(f"✅ User '{user['name']}' was unbanned by admin")
    return {"msg": "Unbanned"}

@router.delete("/users/{user_id}")
async def delete_user(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.delete_one({"_id": ObjectId(user_id)})
    await db.products.delete_many({"seller_id": str(user_id)})
    await add_log(f"🗑️ User '{user['name']}' was deleted along with their products")
    return {"msg": "Deleted"}

# ── PENDING ACTIONS (badge / warn / ban approvals) ────────────────────
# Returns all sellers that have a pending_action set by the review system
@router.get("/pending-actions")
async def get_pending_actions():
    sellers = await db.users.find(
        {"pending_action": {"$in": ["badge", "warn", "ban"]}}
    ).to_list(100)
    return [fix_id(s) for s in sellers]

# Admin APPROVES badge for a seller
@router.put("/users/{user_id}/approve-badge")
async def approve_badge(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return {"error": "User not found"}
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"trusted_badge": True, "pending_action": None}}
    )
    await add_log(f"🏅 Trusted badge granted to seller '{user['name']}' by admin")
    return {"msg": "Badge granted"}

# Admin REJECTS badge request (clears pending without granting)
@router.put("/users/{user_id}/reject-badge")
async def reject_badge(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return {"error": "User not found"}
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"pending_action": None}}
    )
    await add_log(f"❌ Badge request rejected for seller '{user['name']}' by admin")
    return {"msg": "Badge request rejected"}

# Admin APPROVES warning for a seller
@router.put("/users/{user_id}/approve-warn")
async def approve_warn(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return {"error": "User not found"}
    new_warning_count = user.get("warning_count", 0) + 1
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"warning_count": new_warning_count, "pending_action": None}}
    )
    await add_log(f"⚠️ Warning #{new_warning_count} issued to seller '{user['name']}' by admin")
    return {"msg": "Warning issued", "warning_count": new_warning_count}

# Admin APPROVES ban for a seller
@router.put("/users/{user_id}/approve-ban")
async def approve_ban(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return {"error": "User not found"}
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_banned": True, "pending_action": None}}
    )
    await add_log(f"🚫 Seller '{user['name']}' banned after review threshold reached")
    return {"msg": "Seller banned"}

# Admin DISMISSES any pending action (clears without acting)
@router.put("/users/{user_id}/dismiss-action")
async def dismiss_action(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return {"error": "User not found"}
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"pending_action": None}}
    )
    await add_log(f"🔕 Pending action dismissed for seller '{user['name']}' by admin")
    return {"msg": "Action dismissed"}

# ── PRODUCTS ──────────────────────────────────────────────────────────
@router.get("/products")
async def get_all_products(search: str = "", category: str = ""):
    query = {}
    if search:
        query["title"] = {"$regex": search, "$options": "i"}
    if category:
        query["category"] = category
    products = await db.products.find(query).to_list(200)
    return [fix_id(p) for p in products]

@router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    await db.products.delete_one({"_id": ObjectId(product_id)})
    await add_log(f"🗑️ Product '{product['title']}' was removed by admin")
    return {"msg": "Deleted"}

# ── REPORTS (legacy untrustworthy_count based) ────────────────────────
@router.post("/users/{user_id}/report")
async def report_seller(user_id: str):
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$inc": {"untrustworthy_count": 1}}
    )
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    count = user.get("untrustworthy_count", 0)
    if count > 5:
        await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": {"is_banned": True}})
        await add_log(f"⚠️ User '{user['name']}' was auto-banned after {count} reports")
        return {"msg": "Auto-banned", "count": count}
    await add_log(f"🚩 User '{user['name']}' was reported ({count} total reports)")
    return {"msg": "Reported", "count": count}

@router.get("/reports")
async def get_reported_sellers():
    users = await db.users.find(
        {"untrusty_score": {"$gt": 0}}
    ).sort("untrusty_score", -1).to_list(100)
    return [fix_id(u) for u in users]

@router.put("/users/{user_id}/clear-reports")
async def clear_reports(user_id: str):
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"untrusty_score": 0, "untrustworthy_count": 0, "is_banned": False, "pending_action": None}}
    )
    await add_log(f"🔄 Reports cleared for user '{user['name']}' by admin")
    return {"msg": "Reports cleared"}