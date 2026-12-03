from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.student import StudentProfile
from app.schemas.user import UserRegister, UserLogin, Token, UserResponse
from app.utils.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _authenticate_and_issue_token(email: str, password: str, db: Session) -> Token:
    """
    Shared credential verification and JWT issuance logic for JSON login and OAuth2 token routes.
    """
    user = db.query(User).filter(User.email == email.lower().strip()).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is currently inactive"
        )

    access_token = create_access_token(subject=user.id, role=user.role)

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        user_id=user.id,
        full_name=user.full_name,
        email=user.email
    )

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register_student(payload: UserRegister, db: Session = Depends(get_db)):
    """
    Registers a new student, creates user account and corresponding student profile.
    """
    if payload.password != payload.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password and confirmation password do not match"
        )

    # Check existing email
    existing_user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists"
        )

    hashed_pw = get_password_hash(payload.password)
    
    # Create User record
    new_user = User(
        email=payload.email.lower().strip(),
        hashed_password=hashed_pw,
        full_name=payload.full_name.strip(),
        role="student",
        is_active=True
    )
    db.add(new_user)
    db.flush()

    # Create Student Profile record
    new_profile = StudentProfile(
        user_id=new_user.id,
        college_name=payload.college_name.strip(),
        department=payload.department.strip(),
        graduation_year=payload.graduation_year
    )
    db.add(new_profile)
    db.commit()
    db.refresh(new_user)

    access_token = create_access_token(subject=new_user.id, role=new_user.role)

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=new_user.role,
        user_id=new_user.id,
        full_name=new_user.full_name,
        email=new_user.email
    )

@router.post("/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticates student or administrator credentials via JSON and returns a JWT token.
    """
    return _authenticate_and_issue_token(payload.email, payload.password, db)


@router.post("/token", response_model=Token)
def login_oauth2_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """
    OAuth2 password-flow compatible token endpoint for Swagger UI Authorize.
    Treats the OAuth2 `username` form field as the user's institutional email.
    """
    return _authenticate_and_issue_token(form_data.username, form_data.password, db)

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """
    Returns authenticated user metadata.
    """
    return current_user
