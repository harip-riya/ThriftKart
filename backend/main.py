import asyncio
import sys
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Fix for Windows + Python 3.10+ event loop issue
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from auth import router as auth_router
from products import router as products_router
from cart import router as cart_router
from wishlist import router as wishlist_router
from orders import router as orders_router
from chat import router as chat_router
from admin import router as admin_router
from admin import bootstrap_admin
from users import router as users_router
from reviews import router as reviews_router
from offers import router as offers_router

load_dotenv()
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    try:
        await asyncio.wait_for(bootstrap_admin(), timeout=5.0)
    except asyncio.TimeoutError:
        print("[ThriftKart] bootstrap_admin timed out — skipping")
    except Exception as e:
        print(f"[ThriftKart] bootstrap_admin failed: {e} — skipping")

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(wishlist_router)
app.include_router(orders_router)
app.include_router(chat_router)
app.include_router(admin_router)
app.include_router(users_router)
app.include_router(reviews_router)
app.include_router(offers_router)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
def home():
    return {"msg": "ThriftKart backend running"}