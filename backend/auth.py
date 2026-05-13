from fastapi import APIRouter
from database import db

router = APIRouter()

# SIGNUP (USER ONLY)
@router.post("/signup")
async def signup(user: dict):

    existing = await db.users.find_one({"email": user["email"]})

    if existing:
        return {"error": "User already exists"}

    await db.users.insert_one(user)

    return {"msg": "User created"}

# LOGIN
@router.post("/login")
async def login(data: dict):
    user = await db.users.find_one({"email": data["email"]})

    if not user or user["password"] != data["password"]:
        return {"error": "Invalid credentials"}

    return {
    "user_id": str(user["_id"]),
    "role": user.get("role", "user"),
    "email": user["email"],
    "name": user["name"]
} 

@router.post("/add-product")
async def add_product(data: dict):
    await db.products.insert_one(data)
    return {"msg": "added"}