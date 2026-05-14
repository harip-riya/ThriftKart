from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()

async def add_log(message: str):
    await db.logs.insert_one({
        "message": message,
        "created_at": datetime.utcnow()
    })

@router.post("/signup")
async def signup(user: dict):
    banned = await db.users.find_one({
        "$or": [{"email": user["email"]}, {"phone": user.get("phone", "")}],
        "is_banned": True
    })
    if banned:
        return {"error": "This account has been banned. You cannot register again."}

    existing = await db.users.find_one({"email": user["email"]})
    if existing:
        return {"error": "User already exists"}

    user["role"] = user.get("role", "user")
    await db.users.insert_one(user)
    await add_log(f"🆕 New user signed up: {user['name']} ({user['email']})")
    return {"msg": "User created"}

@router.post("/login")
async def login(data: dict):
    user = await db.users.find_one({"email": data["email"]})

    if not user or user["password"] != data["password"]:
        return {"error": "Invalid credentials"}

    if user.get("is_banned"):
        await add_log(f"Banned user attempted login: {user['name']} ({user['email']})")
        return {"error": "Your account has been banned by the admin. Contact support."}

    # Don't log admin logins
    if user.get("role") != "admin":
        await add_log(f"{user['name']} ({user['email']}) logged in.")

    return {
        "user_id": str(user["_id"]),
        "role": user.get("role", "user"),
        "email": user["email"],
        "name": user["name"]
    }

@router.post("/add-product")
async def add_product(data: dict):
    await db.products.insert_one(data)
    await add_log(f"New product listed by {data.get('seller', 'unknown')}")
    return {"msg": "added"}