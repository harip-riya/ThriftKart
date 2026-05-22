"""
Shared notification helper — timestamps always stored as UTC ISO with Z suffix.
"""
from database import db
from datetime import datetime, timezone


def _utcnow_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


async def push_notification(
    user_email: str,
    notif_type: str,
    title: str,
    message: str,
    product_id: str = "",
    order_id: str = "",
    extra: dict = None,
):
    doc = {
        "user_email":  user_email,
        "type":        notif_type,
        "title":       title,
        "message":     message,
        "product_id":  product_id,
        "order_id":    order_id,
        "read":        False,
        "created_at":  _utcnow_iso(),
    }
    if extra:
        doc.update(extra)
    await db.notifications.insert_one(doc)