from fastapi import APIRouter, Query
from database import db
from bson import ObjectId
from fastapi import UploadFile, File, Form
import shutil, os
from bson import ObjectId

router = APIRouter()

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
    return {"msg": "Product listed successfully"}