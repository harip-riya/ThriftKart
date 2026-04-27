from fastapi import APIRouter
from database import db

router = APIRouter()

# SIGNUP (USER ONLY)
@router.post("/signup")
async def signup(user: dict):
    user["role"] = "user"  # force role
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
        "role": user["role"]
    }

@router.post("/add-product")
async def add_product(data: dict):
    await db.products.insert_one(data)
    return {"msg": "added"}