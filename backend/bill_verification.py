# bill_verification.py
# Sends GST bill image to Gemini Vision, extracts purchase year + product name,
# then validates the seller's claimed condition against condition_rules.py

import os, base64, json, httpx
from condition_rules import is_condition_valid, condition_mismatch_reason, get_max_condition

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")  # set in your .env
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-1.5-flash:generateContent"
)

PROMPT = """
You are a document parser for an e-commerce platform.
Analyze this image and extract the following as JSON:

{
  "purchase_year": <4-digit integer year or null if not found>,
  "product_name": "<product name or null>"
}

Rules:
- purchase_year: find any date on the document and extract the year.
- product_name: the main product name if visible.

Respond ONLY with the JSON object. No explanation, no markdown.
"""

async def extract_bill_info(image_bytes: bytes, mime_type: str = "image/jpeg") -> dict:
    """
    Call Gemini Vision with the bill image bytes.
    Returns dict with keys: purchase_year, product_name
    On any error returns {"purchase_year": None, "product_name": None, "error": str}
    """
    if not GEMINI_API_KEY:
        return {"purchase_year": None, "product_name": None, "error": "GEMINI_API_KEY not set"}

    b64 = base64.b64encode(image_bytes).decode("utf-8")

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": PROMPT},
                    {"inline_data": {"mime_type": mime_type, "data": b64}},
                ]
            }
        ],
        "generationConfig": {"temperature": 0},
    }

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{GEMINI_URL}?key={GEMINI_API_KEY}", json=payload
            )
            resp.raise_for_status()
            data = resp.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            # Strip markdown fences if present
            if raw_text.startswith("```"):
                raw_text = raw_text.split("```")[1]
                if raw_text.startswith("json"):
                    raw_text = raw_text[4:]
            result = json.loads(raw_text)
            return result
    except Exception as e:
        return {"purchase_year": None, "product_name": None, "error": str(e)}


def evaluate_listing(
    category: str,
    claimed_condition: str,
    purchase_year: int | None,
    years_used: float | None,
    current_year: int = 2025,
) -> dict:
    """
    Given extracted bill info + seller inputs, decide if there's a mismatch.
    Returns:
      {
        "flagged": bool,
        "age_years": float or None,
        "max_allowed_condition": str or None,
        "reason": str or None,
      }
    """
    # Determine effective age
    age_years: float | None = None

    if purchase_year:
        bill_age = current_year - purchase_year
        if years_used is not None:
            # Take the greater of the two (safer for buyers)
            age_years = max(float(bill_age), float(years_used))
        else:
            age_years = float(bill_age)
    elif years_used is not None:
        age_years = float(years_used)

    if age_years is None:
        # No age info at all — can't verify
        return {"flagged": False, "age_years": None, "max_allowed_condition": None, "reason": None}

    # Age sanity check
    if age_years < 0:
        return {
            "flagged": True,
            "age_years": age_years,
            "max_allowed_condition": None,
            "reason": "Purchase year is in the future — bill may be fraudulent.",
        }

    valid = is_condition_valid(category, age_years, claimed_condition)
    max_cond = get_max_condition(category, age_years)

    if not valid:
        return {
            "flagged": True,
            "age_years": age_years,
            "max_allowed_condition": max_cond,
            "reason": condition_mismatch_reason(category, age_years, claimed_condition),
        }

    return {"flagged": False, "age_years": age_years, "max_allowed_condition": max_cond, "reason": None}