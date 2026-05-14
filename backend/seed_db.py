import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def main():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["thriftkart"]
    product = {
        "title": "Futuristic Smartphone Pro",
        "description": "State-of-the-art smartphone with holographic display.",
        "price": 85000,
        "category": "Phones",
        "condition": "Like New",
        "location": "Bangalore",
        "seller": "FutureTech",
        "seller_id": "seller@future.com",
        "image_url": "/images/smartphone.png"
    }
    result = await db.products.insert_one(product)
    print(f"Dummy product inserted with ID: {result.inserted_id}")

if __name__ == "__main__":
    asyncio.run(main())
