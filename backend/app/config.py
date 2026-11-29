"""
Shared runtime configuration read once from environment variables.
"""
import os

# ADMIN_PHONES: comma-separated phone numbers allowed into /admin/*.
ADMIN_PHONES = {p.strip().replace(" ", "") for p in os.getenv("ADMIN_PHONES", "").split(",") if p.strip()}


def is_admin_phone(phone: str) -> bool:
    return phone.strip().replace(" ", "") in ADMIN_PHONES
