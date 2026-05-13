from fastapi import APIRouter, Query
from database import db
from bson import ObjectId
from fastapi import UploadFile, File, Form
import shutil, os
import asyncio
import random

router = APIRouter()

@router.put("/products/{product_id}")
async def update_product(
    product_id: str,
    title: str = Form(...),
    description: str = Form(""),
    price: float = Form(...),
    category: str = Form(...),
    condition: str = Form(""),
    location: str = Form(""),
    image: UploadFile = File(None)
):
    update = {
        "title": title,
        "description": description,
        "price": price,
        "category": category,
        "condition": condition,
        "location": location,
    }
    if image:
        path = f"uploads/{image.filename}"
        with open(path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        update["image_url"] = f"/uploads/{image.filename}"

    await db.products.update_one({"_id": ObjectId(product_id)}, {"$set": update})
    return {"msg": "Product updated"}

@router.get("/products/seller/{seller_id}")
async def get_seller_products(seller_id: str):
    products = await db.products.find({"seller_id": seller_id}).to_list(100)
    for p in products:
        p["id"] = str(p["_id"])
        del p["_id"]
    return products

@router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    await db.products.delete_one({"_id": ObjectId(product_id)})
    return {"msg": "Product deleted"}

@router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    if not product:
        return {"error": "Product not found"}
    product["id"] = str(product["_id"])
    del product["_id"]
    return product

@router.get("/products")
async def get_products(search: str = Query(""), category: str = Query("")):
    query = {}
    
    if search:
        query["title"] = {"$regex": search, "$options": "i"}
    
    if category:
        query["category"] = category

    products = await db.products.find(query).to_list(100)
    
    for p in products:
        p["id"] = str(p["_id"])
        del p["_id"]
    
    return products

@router.post("/products")
async def add_product(
    title: str = Form(...),
    description: str = Form(""),
    price: float = Form(...),
    category: str = Form(...),
    condition: str = Form(""),
    location: str = Form(""),
    seller: str = Form(""),
    seller_id: str = Form(""),
    image: UploadFile = File(None)
):
    image_url = ""
    if image:
        path = f"uploads/{image.filename}"
        with open(path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        image_url = f"/uploads/{image.filename}"

    product = {
        "title": title,
        "description": description,
        "price": price,
        "category": category,
        "condition": condition,
        "location": location,
        "seller": seller,
        "seller_id": seller_id,
        "image_url": image_url
    }
    await db.products.insert_one(product)

    # Initialize seller stats if first-time seller
    seller = await db.users.find_one({"email": seller_id})

    if seller and "trust_score" not in seller:
        await db.users.update_one(
            {"email": seller_id},
            {
                "$set": {
                    "trust_score": 0,
                    "untrusty_score": 0,
                "warning_count": 0,
                "trusted_badge": False,
                "is_banned": False
            }
        }
    )

    return {"msg": "Product listed successfully"}

@router.post("/products/search/image")
async def search_by_image(image: UploadFile = File(...)):
    os.makedirs("uploads", exist_ok=True)
    path = f"uploads/search_{image.filename}"
    with open(path, "wb") as f:
        shutil.copyfileobj(image.file, f)
        
    # Simulate AI scanning time (1.5 seconds)
    await asyncio.sleep(1.5)
    
    # Mock behavior: return up to 4 random products to simulate "visual similarity"
    all_products = await db.products.find().to_list(100)
    if not all_products:
        return []
        
    random.shuffle(all_products)
    results = all_products[:4]
    
    for p in results:
        p["id"] = str(p["_id"])
        del p["_id"]
        
    return results