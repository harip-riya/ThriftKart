# condition_rules.py
# Maps product category + age (years) → maximum allowed condition label
# "Like New" > "Good" > "Fair" > "Poor"

CONDITION_RANK = {
    "Like New": 4,
    "Good": 3,
    "Fair": 2,
    "Poor": 1,
}

RANK_TO_CONDITION = {v: k for k, v in CONDITION_RANK.items()}

# Rules: list of (max_age_years, max_condition) tuples, ordered ascending by age
# If product age <= max_age_years → allowed condition is max_condition or lower
CATEGORY_RULES = {
    "Phones": [
        (1,  "Like New"),
        (2,  "Good"),
        (4,  "Fair"),
        (999, "Poor"),
    ],
    "Laptops": [
        (1,  "Like New"),
        (3,  "Good"),
        (6,  "Fair"),
        (999, "Poor"),
    ],
    "Tablets": [
        (1,  "Like New"),
        (3,  "Good"),
        (5,  "Fair"),
        (999, "Poor"),
    ],
    "Cameras": [
        (2,  "Like New"),
        (4,  "Good"),
        (8,  "Fair"),
        (999, "Poor"),
    ],
    "Audio": [
        (2,  "Like New"),
        (5,  "Good"),
        (10, "Fair"),
        (999, "Poor"),
    ],
    "Gaming": [
        (1,  "Like New"),
        (3,  "Good"),
        (6,  "Fair"),
        (999, "Poor"),
    ],
    "TVs": [
        (2,  "Like New"),
        (5,  "Good"),
        (10, "Fair"),
        (999, "Poor"),
    ],
    "Accessories": [
        (1,  "Like New"),
        (3,  "Good"),
        (6,  "Fair"),
        (999, "Poor"),
    ],
}

DEFAULT_RULES = [
    (1,  "Like New"),
    (3,  "Good"),
    (6,  "Fair"),
    (999, "Poor"),
]


def get_max_condition(category: str, age_years: float) -> str:
    """Return the maximum allowed condition string for a given category and age."""
    rules = CATEGORY_RULES.get(category, DEFAULT_RULES)
    for max_age, max_cond in rules:
        if age_years <= max_age:
            return max_cond
    return "Poor"


def is_condition_valid(category: str, age_years: float, claimed_condition: str) -> bool:
    """Return True if the claimed condition is within the allowed range for the age."""
    max_cond = get_max_condition(category, age_years)
    claimed_rank = CONDITION_RANK.get(claimed_condition, 0)
    allowed_rank = CONDITION_RANK.get(max_cond, 0)
    return claimed_rank <= allowed_rank


def condition_mismatch_reason(category: str, age_years: float, claimed_condition: str) -> str:
    max_cond = get_max_condition(category, age_years)
    return (
        f"A {age_years:.1f}-year-old {category} item cannot be listed as '{claimed_condition}'. "
        f"Maximum allowed condition is '{max_cond}'."
    )