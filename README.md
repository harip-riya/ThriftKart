# ThriftKart 🛒

A full-stack peer-to-peer marketplace for buying and selling second-hand electronics in India. ThriftKart includes AI-powered GST bill verification, real-time chat, an admin moderation panel, and a trust/reputation system for sellers.

---

## Features

### Buyers
- Browse listings by category (Phones, Laptops, Tablets, Cameras, Audio, Gaming, Accessories, TVs)
- Search by keyword or upload an image for visual search
- Wishlist, cart, checkout, and order tracking
- Leave star ratings and reviews after purchase
- Make offers on listings
- Real-time chat with sellers via WebSocket

### Sellers
- List electronics with photos, condition, price, and location
- Upload a GST bill for AI-powered verification (Gemini Vision)
- Edit or delete listings
- Receive warnings and notifications from admin
- Build a trust score through buyer ratings — earn a Trusted Seller badge

### Admin
- Dashboard with live stats: users, products, bans, flagged listings
- Moderation queue: approve badge requests, issue warnings, ban/unban sellers
- GST bill condition-flag review: approve, fix condition, warn seller, or remove listing
- Growth charts (6-month and 24-hour)
- Live login activity feed
- Notification system for sellers

### AI Verification (Gemini Vision)
- Extracts purchase year and product name from uploaded GST bill images
- Cross-checks seller's claimed condition against product age using configurable rules
- Flags suspicious listings for admin review
- Detects non-genuine or unrelated bill images

---

## Tech Stack

### Backend
| Package | Purpose |
|---|---|
| `fastapi` | REST API + WebSocket server |
| `uvicorn` | ASGI server |
| `motor` | Async MongoDB driver |
| `pymongo` / `bson` | MongoDB ObjectId handling |
| `python-multipart` | File/form upload support |
| `httpx` | Async HTTP client (Gemini API calls) |
| `google-generativeai` / Gemini REST | GST bill vision analysis |
| `python-dotenv` | Environment variable management |

### Frontend
| Package | Purpose |
|---|---|
| React + Vite | UI framework and build tool |
| React Router | Client-side routing |
| Framer Motion | Animations and transitions |
| Lucide React | Icon library |
| Axios (`api.js`) | HTTP client for API calls |
| React Hot Toast | Toast notifications |
| Tailwind CSS | Styling |

### Database
- **MongoDB** — users, products, orders, messages, notifications, reviews, logs

---

## Project Structure

```
thriftkart/
├── backend/
│   ├── main.py               # FastAPI app entry point
│   ├── auth.py               # Login / signup
│   ├── products.py           # Product CRUD + GST bill upload
│   ├── admin.py              # Admin routes (stats, moderation, flags)
│   ├── bill_verification.py  # Gemini Vision + condition rules
│   ├── condition_rules.py    # Age-based condition validation logic
│   ├── cart.py
│   ├── wishlist.py
│   ├── orders.py
│   ├── chat.py               # WebSocket chat
│   ├── users.py
│   ├── reviews.py
│   ├── database.py           # MongoDB connection
│   └── uploads/              # Saved product images and GST bills
│
└── frontend/
    └── src/
        ├── pages/
        │   ├── Home.jsx
        │   ├── Sell.jsx
        │   ├── ProductDetail.jsx
        │   ├── MyListings.jsx
        │   ├── Orders.jsx
        │   ├── Wishlist.jsx
        │   ├── Offers.jsx
        │   ├── Checkout.jsx
        │   ├── Payment.jsx
        │   ├── Chat.jsx
        │   ├── Inbox.jsx
        │   ├── Profile.jsx
        │   ├── Settings.jsx
        │   ├── Login.jsx
        │   ├── Signup.jsx
        │   ├── Splash.jsx
        │   ├── Help.jsx
        │   └── Admin.jsx
        ├── components/
        │   └── Navbar.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── api/
            └── api.js
```

---

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB (local or Atlas)
- A Gemini API key ([get one here](https://aistudio.google.com/app/apikey))

### Backend Setup

```bash
cd backend
pip install fastapi uvicorn motor pymongo python-multipart httpx python-dotenv
```

Create a `.env` file:

```env
GEMINI_API_KEY=your_gemini_api_key_here
MONGO_URI=mongodb://localhost:27017
```

Run the server:

```bash
uvicorn main:app --reload
```

The API will be available at `http://127.0.0.1:8000`.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

Create a `.env` file in the frontend root if you need to override the API base URL:

```env
VITE_API_URL=http://127.0.0.1:8000
```

### Admin Account

An admin account is created automatically on first startup:

```
Email:    admin@thriftkart.com
Password: admin123
```

> **Change this password before deploying to production.**

---

## Environment Variables

| Variable | Where | Description |
|---|---|---|
| `GEMINI_API_KEY` | backend `.env` | Google Gemini Vision API key |
| `MONGO_URI` | backend `.env` | MongoDB connection string |
| `VITE_API_URL` | frontend `.env` | Backend base URL (default: `http://127.0.0.1:8000`) |

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/login` | User login |
| POST | `/signup` | User registration |
| GET | `/products` | List products (with search/category filter) |
| POST | `/products` | Create listing (with optional GST bill) |
| PUT | `/products/:id` | Update listing |
| DELETE | `/products/:id` | Delete listing |
| GET | `/products/seller/:email` | Get seller's listings |
| GET | `/admin/stats` | Dashboard stats |
| GET | `/admin/verification-flags` | Flagged listings pending review |
| PUT | `/admin/verification/:id/approve` | Approve flagged listing |
| PUT | `/admin/verification/:id/change-condition` | Fix listing condition |
| POST | `/admin/verification/:id/warn-seller` | Warn seller |
| DELETE | `/admin/verification/:id/remove` | Remove fraudulent listing |
| WS | `/ws/chat/:sender/:receiver/:product` | Real-time chat |

---

## Notes

- Uploaded files (product images, GST bills) are stored locally in `backend/uploads/`. For production, replace with cloud storage (S3, Cloudinary, etc.) and store only the URL in MongoDB.
- Payments in the current version are UI-only (no real payment gateway is integrated).
- Image search returns randomised results (mock implementation).