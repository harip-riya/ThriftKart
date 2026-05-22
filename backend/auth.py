from fastapi import APIRouter
from database import db
from bson import ObjectId
from datetime import datetime
import bcrypt

router = APIRouter()

def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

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

    # Hash the password before storing
    user["password"] = hash_password(user["password"])
    user["role"] = user.get("role", "user")
    user["created_at"] = datetime.utcnow()  # required for growth chart
    await db.users.insert_one(user)
    await add_log(f"🆕 New user signed up: {user['name']} ({user['email']})")
    return {"msg": "User created"}

@router.post("/login")
async def login(data: dict):
    user = await db.users.find_one({"email": data["email"]})

    # Use constant-time bcrypt comparison instead of == 
    if not user or not verify_password(data["password"], user["password"]):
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
    data["created_at"] = datetime.utcnow()  # required for growth chart
    await db.products.insert_one(data)
    await add_log(f"New product listed by {data.get('seller', 'unknown')}")
    return {"msg": "added"}