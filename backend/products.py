from fastapi import APIRouter, Query
from database import db
from bson import ObjectId
from fastapi import UploadFile, File, Form
import shutil, os, asyncio, random
from datetime import datetime

from bill_verification import extract_bill_info, evaluate_listing

router = APIRouter()


# ── helpers ──────────────────────────────────────────────────────────────────

def _save_upload(upload: UploadFile, prefix: str = "") -> str:
    """Save an UploadFile to disk and return the URL path.
    NOTE: The file stream must not have been read before calling this.
    """
    os.makedirs("uploads", exist_ok=True)
    filename = f"{prefix}{upload.filename}"
    disk_path = f"uploads/{filename}"   # FIX: relative path matches makedirs
    with open(disk_path, "wb") as f:
        shutil.copyfileobj(upload.file, f)
    return f"/uploads/{filename}"


def _save_bytes(data: bytes, filename: str) -> str:
    """Save raw bytes to disk and return the URL path.
    Used when the file stream has already been consumed via .read().
    """
    os.makedirs("uploads", exist_ok=True)
    disk_path = f"uploads/{filename}"
    with open(disk_path, "wb") as f:
        f.write(data)
    return f"/uploads/{filename}"


# ── UPDATE product ─────────────────────────────────────────────────────────

@router.put("/products/{product_id}")
async def update_product(
    product_id: str,
    title: str = Form(...),
    description: str = Form(""),
    price: float = Form(...),
    category: str = Form(...),
    condition: str = Form(""),
    location: str = Form(""),
    years_used: float = Form(None),
    image: UploadFile = File(None),
    gst_bill: UploadFile = File(None),
):
    update = {
        "title": title,
        "description": description,
        "price": price,
        "category": category,
        "condition": condition,
        "location": location,
    }

    if years_used is not None:
        update["years_used"] = years_used

    if image:
        update["image_url"] = _save_upload(image)

    # Re-verify bill if a new one is uploaded
    if gst_bill:
        # FIX: read bytes first, then save via _save_bytes so the stream
        # isn't exhausted before the file gets written to disk.
        bill_bytes = await gst_bill.read()
        mime = gst_bill.content_type or "image/jpeg"
        bill_url = _save_bytes(bill_bytes, gst_bill.filename)
        update["gst_bill_url"] = bill_url

        gemini_info = await extract_bill_info(bill_bytes, mime)
        update["bill_extracted"] = gemini_info

        verdict = evaluate_listing(
            category=category,
            claimed_condition=condition,
            purchase_year=gemini_info.get("purchase_year"),
            years_used=years_used,
        )
        update["verification"] = {
            **verdict,
            "is_likely_genuine": gemini_info.get("is_likely_genuine", True),
            "product_name_on_bill": gemini_info.get("product_name"),
            "verified_at": datetime.utcnow().isoformat() + "Z",
            "admin_action": None,
            "admin_note": None,
        }
        if not gemini_info.get("is_likely_genuine", True):
            update["verification"]["flagged"] = True
            update["verification"]["reason"] = (
                (update["verification"].get("reason") or "")
                + " Bill appears to be non-genuine or unrelated to electronics."
            ).strip()

    await db.products.update_one({"_id": ObjectId(product_id)}, {"$set": update})
    return {"msg": "Product updated", "verification": update.get("verification")}


# ── GET seller products ────────────────────────────────────────────────────

@router.get("/products/seller/{seller_id}")
async def get_seller_products(seller_id: str):
    products = await db.products.find({"seller_id": seller_id}).to_list(100)
    for p in products:
        p["id"] = str(p["_id"])
        del p["_id"]
    return products


# ── MARK product as sold ──────────────────────────────────────────────────

@router.put("/products/{product_id}/mark-sold")
async def mark_product_sold(product_id: str):
    await db.products.update_one(
        {"_id": ObjectId(product_id)},
        {"$set": {"status": "sold", "sold_at": datetime.utcnow().isoformat()}}
    )
    return {"msg": "Product marked as sold"}


# ── DELETE product ─────────────────────────────────────────────────────────

@router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    await db.products.delete_one({"_id": ObjectId(product_id)})
    return {"msg": "Product deleted"}


# ── GET single product ─────────────────────────────────────────────────────

@router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"_id": ObjectId(product_id)})
    if not product:
        return {"error": "Product not found"}

    # Block access if flagged and not yet actioned
    v = product.get("verification") or {}
    if v.get("flagged") and not v.get("admin_action"):
        return {"error": "This listing is under review"}

    # Sold products are still accessible (for order history) but marked
    product["is_sold"] = product.get("status") == "sold"

    product["id"] = str(product["_id"])
    del product["_id"]
    return product


# ── GET all products ───────────────────────────────────────────────────────

@router.get("/products")
async def get_products(search: str = Query(""), category: str = Query("")):
    query = {}
    if search:
        query["title"] = {"$regex": search, "$options": "i"}
    if category:
        query["category"] = category

    # ── Hide flagged listings pending admin review ──────────────────
    query["$or"] = [
        {"verification": None},
        {"verification.flagged": {"$ne": True}},
        {"verification.admin_action": {"$ne": None}},  # approved/warned/changed = visible
    ]

    # ── Hide sold listings from browse/search ────────────────────────
    query["status"] = {"$ne": "sold"}

    products = await db.products.find(query).to_list(100)
    for p in products:
        p["id"] = str(p["_id"])
        del p["_id"]
    return products


# ── POST new product (with optional GST bill verification) ─────────────────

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
    years_used: float = Form(None),
    image: UploadFile = File(None),
    gst_bill: UploadFile = File(None),
):
    image_url = ""
    if image:
        image_url = _save_upload(image)

    # ── Bill verification ──────────────────────────────────────────────
    gst_bill_url = ""
    verification = None

    if gst_bill:
        # FIX: read bytes first for Gemini, then save via _save_bytes.
        # Previously, gst_bill.read() consumed the stream so _save_upload
        # wrote an empty file — causing gst_bill_url to point to nothing.
        bill_bytes = await gst_bill.read()
        mime = gst_bill.content_type or "image/jpeg"
        gst_bill_url = _save_bytes(bill_bytes, f"bill_{gst_bill.filename}")

        gemini_info = await extract_bill_info(bill_bytes, mime)

        verdict = evaluate_listing(
            category=category,
            claimed_condition=condition,
            purchase_year=gemini_info.get("purchase_year"),
            years_used=years_used,
        )

        is_genuine = gemini_info.get("is_likely_genuine", True)
        flagged = verdict["flagged"] or not is_genuine
        reason = verdict.get("reason") or ""
        if not is_genuine:
            reason = (reason + " Bill appears to be non-genuine or unrelated to electronics.").strip()

        verification = {
            "flagged": flagged,
            "age_years": verdict.get("age_years"),
            "max_allowed_condition": verdict.get("max_allowed_condition"),
            "reason": reason or None,
            "is_likely_genuine": is_genuine,
            "product_name_on_bill": gemini_info.get("product_name"),
            "purchase_year": gemini_info.get("purchase_year"),
            "verified_at": datetime.utcnow().isoformat() + "Z",
            "admin_action": None,   # "approved" | "condition_changed" | "removed" | "warned"
            "admin_note": None,
        }

    product = {
        "title": title,
        "description": description,
        "price": price,
        "category": category,
        "condition": condition,
        "location": location,
        "seller": seller,
        "seller_id": seller_id,
        "image_url": image_url,
        "gst_bill_url": gst_bill_url,
        "years_used": years_used,
        "verification": verification,
        "created_at": datetime.utcnow(),
    }

    result = await db.products.insert_one(product)
    product_id = str(result.inserted_id)

    # Initialise seller trust fields if first-time seller
    seller_doc = await db.users.find_one({"email": seller_id})
    if seller_doc and "trust_score" not in seller_doc:
        await db.users.update_one(
            {"email": seller_id},
            {
                "$set": {
                    "trust_score": 0,
                    "untrusty_score": 0,
                    "warning_count": 0,
                    "trusted_badge": False,
                    "is_banned": False,
                }
            },
        )

    return {
        "msg": "Product listed successfully",
        "product_id": product_id,
        "verification": verification,
    }


# ── Image search (mock) ────────────────────────────────────────────────────

@router.post("/products/search/image")
async def search_by_image(image: UploadFile = File(...)):
    os.makedirs("uploads", exist_ok=True)
    path = f"uploads/search_{image.filename}"
    with open(path, "wb") as f:
        shutil.copyfileobj(image.file, f)

    await asyncio.sleep(1.5)

    all_products = await db.products.find().to_list(100)
    if not all_products:
        return []

    random.shuffle(all_products)
    results = all_products[:4]
    for p in results:
        p["id"] = str(p["_id"])
        del p["_id"]
    return results