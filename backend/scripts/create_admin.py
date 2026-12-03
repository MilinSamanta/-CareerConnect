import argparse
import getpass
import os
import re
import sys
from pathlib import Path
from typing import Optional, Tuple

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy.orm import Session
from app.database import SessionLocal, init_database
from app.models.user import User
from app.utils.security import get_password_hash

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
MIN_PASSWORD_LENGTH = 12


def validate_email(email: str) -> str:
    cleaned = email.strip().lower()
    if not cleaned or not EMAIL_REGEX.match(cleaned):
        raise ValueError("Please provide a valid institutional email address.")
    return cleaned


def validate_full_name(full_name: str) -> str:
    cleaned = full_name.strip()
    if len(cleaned) < 2:
        raise ValueError("Full name must be at least 2 characters long.")
    return cleaned


def validate_password_strength(password: str, email: Optional[str] = None) -> None:
    """
    Enforce strong password complexity for administrator accounts.
    Never logs or echoes the password value in error messages.
    """
    if not password or password != password.strip():
        raise ValueError("Password must not be empty or have leading/trailing whitespace.")
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(
            f"Password must be at least {MIN_PASSWORD_LENGTH} characters long."
        )
    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must include at least one lowercase letter.")
    if not re.search(r"[0-9]", password):
        raise ValueError("Password must include at least one numeric digit.")
    if not re.search(r"[^A-Za-z0-9]", password):
        raise ValueError("Password must include at least one special character.")

    if email:
        local_part = email.split("@", 1)[0].lower()
        if local_part and len(local_part) >= 3 and local_part in password.lower():
            raise ValueError("Password must not contain the email username.")


def provision_admin(
    db: Session,
    *,
    email: str,
    full_name: str,
    password: str,
    confirm_promote: bool = False,
) -> Tuple[User, str]:
    """
    Create a new administrator account or promote an existing student account
    only when explicitly confirmed.
    """
    clean_email = validate_email(email)
    clean_name = validate_full_name(full_name)
    validate_password_strength(password, email=clean_email)

    existing_user = db.query(User).filter(User.email == clean_email).first()
    if existing_user:
        if existing_user.role == "admin":
            return existing_user, "already_admin"

        if not confirm_promote:
            raise PermissionError(
                f"Account '{clean_email}' currently has role '{existing_user.role}'. "
                "Explicit confirmation is required before promoting it to 'admin'."
            )

        existing_user.role = "admin"
        existing_user.full_name = clean_name
        existing_user.hashed_password = get_password_hash(password)
        existing_user.is_active = True
        db.commit()
        db.refresh(existing_user)
        return existing_user, "promoted"

    new_admin = User(
        email=clean_email,
        hashed_password=get_password_hash(password),
        full_name=clean_name,
        role="admin",
        is_active=True,
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)
    return new_admin, "created"


def _gather_inputs(confirm_promote_flag: bool) -> tuple[str, str, str, bool]:
    env_email = os.getenv("ADMIN_EMAIL", "").strip()
    env_name = os.getenv("ADMIN_FULL_NAME", "").strip()
    env_password = os.getenv("ADMIN_PASSWORD", "")

    email = env_email if env_email else input("Administrator email: ").strip()
    clean_email = validate_email(email)

    full_name = env_name if env_name else input("Administrator full name: ").strip()
    clean_name = validate_full_name(full_name)

    if env_password:
        password = env_password
    else:
        password = getpass.getpass("Administrator password (min 12 chars, mixed): ")
        confirm_pw = getpass.getpass("Confirm administrator password: ")
        if password != confirm_pw:
            raise ValueError("Passwords do not match.")

    validate_password_strength(password, email=clean_email)
    env_confirm = os.getenv("ADMIN_CONFIRM_PROMOTE", "").strip().upper() == "PROMOTE"
    return clean_email, clean_name, password, (confirm_promote_flag or env_confirm)


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Securely provision a CareerConnect administrator account."
    )
    parser.add_argument(
        "--confirm-promote",
        action="store_true",
        help="Explicitly confirm promoting an existing student account to admin.",
    )
    args = parser.parse_args(argv)

    try:
        email, full_name, password, confirm_promote = _gather_inputs(args.confirm_promote)
    except (ValueError, EOFError, KeyboardInterrupt) as exc:
        print(f"Input aborted or invalid: {exc}", file=sys.stderr)
        return 1

    init_database()
    db = SessionLocal()
    try:
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user and existing_user.role == "student" and not confirm_promote:
            if sys.stdin.isatty():
                reply = input(
                    f"Account '{email}' already exists with role 'student'. "
                    "Type 'PROMOTE' to confirm promotion to administrator: "
                ).strip()
                confirm_promote = reply == "PROMOTE"
            if not confirm_promote:
                print(
                    "Promotion declined. Existing student account was left unchanged.",
                    file=sys.stderr,
                )
                return 1

        user, action = provision_admin(
            db,
            email=email,
            full_name=full_name,
            password=password,
            confirm_promote=confirm_promote,
        )
        if action == "already_admin":
            print(f"Administrator account already exists for '{user.email}'. No changes made.")
        elif action == "promoted":
            print(f"Promoted existing account '{user.email}' to administrator.")
        else:
            print(f"Created administrator account for '{user.email}'.")
        return 0
    except Exception as exc:
        db.rollback()
        print(f"Failed to provision administrator: {exc}", file=sys.stderr)
        return 1
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())
