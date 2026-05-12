from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI
from auth import router as auth_router
from products import router as products_router
from cart import router as cart_router
from wishlist import router as wishlist_router
from orders import router as orders_router
from chat import router as chat_router
from fastapi.staticfiles import StaticFiles

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # allow frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(wishlist_router)
app.include_router(orders_router)
app.include_router(chat_router)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
def home():
    return {"msg": "Backend running"}