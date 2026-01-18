from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
from app.core.database import db
from app.models.user import UserCreate, UserOut, Token
from app.core.security import hash_password, verify_password, create_access_token
from app.core.config import settings
import secrets
import random
from datetime import datetime, timedelta, timezone
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

router = APIRouter()

class OtpVerify(BaseModel):
    email: EmailStr
    otp: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

@router.post("/signup")
async def create_user(user_in: UserCreate):
    """
    Creates a new user. If this is the first user ever, they become an admin.
    Otherwise, they become staff. An OTP is sent for verification.
    """
    existing_user = await db.users.find_one({"email": user_in.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Check if any users exist in the database
    user_count = await db.users.count_documents({})

    # Determine the role
    role = "admin" if user_count == 0 else "student"
    
    otp = str(random.randint(100000, 999999))
    otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)

    user_to_create = user_in.model_dump(exclude={"password"})
    user_to_create["hashed_password"] = hash_password(user_in.password)
    user_to_create["otp"] = otp
    user_to_create["otp_expires_at"] = otp_expires_at
    user_to_create["is_verified"] = False
    
    # --- THIS IS THE FIX ---
    # Assign the determined role to the user document
    user_to_create["role"] = role

    new_user = await db.users.insert_one(user_to_create)
    created_user = await db.users.find_one({"_id": new_user.inserted_id})

    # --- Send OTP Email ---
    message = Mail(
        from_email='ritikmanthalkar@gmail.com', # Make sure this is your verified sender
        to_emails=user_in.email,
        subject='Your Realm IQ Verification Code',
        html_content=f'<strong>Your OTP is: {otp}</strong><p>It will expire in 10 minutes.</p>'
    )
    try:
        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        response = sg.send(message)
        print(f"Email sent with status code: {response.status_code}")
    except Exception as e:
        print(f"Error sending email: {e}")
        raise HTTPException(status_code=500, detail="Error sending verification email.")

    return {"message": "User created. Please check your email for the verification OTP."}


@router.post("/verify-otp", response_model=UserOut)
async def verify_otp(otp_data: OtpVerify):
    user = await db.users.find_one({"email": otp_data.email})

    if not user:
        raise HTTPException(status_code=status.HTTP_404, detail="User not found")
    if user.get("is_verified", False):
        raise HTTPException(status_code=400, detail="Account already verified")
    if user.get("otp") != otp_data.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    
    otp_expires_at_aware = user.get("otp_expires_at").replace(tzinfo=timezone.utc)
    if otp_expires_at_aware < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP has expired")

    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"is_verified": True}, "$unset": {"otp": "", "otp_expires_at": ""}}
    )
    
    verified_user = await db.users.find_one({"_id": user["_id"]})
    return verified_user


@router.post("/login", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await db.users.find_one({"email": form_data.username})

    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    if not user.get("is_verified", False):
        raise HTTPException(status_code=400, detail="Account not verified. Please check your email for the OTP.")
    
    access_token = create_access_token(data={"sub": user["email"]})
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    user = await db.users.find_one({"email": request.email})
    if not user:
        return {"message": "If an account with that email exists, a password reset link has been sent."}

    token = secrets.token_urlsafe(32)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)

    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"reset_token": token, "reset_token_expires_at": expires_at}}
    )

    reset_link = f"http://localhost:5173/reset-password?token={token}"
    message = Mail(
        from_email='ritikmanthalkar@gmail.com', # Make sure this is your verified sender
        to_emails=user["email"],
        subject='Your Realm IQ Password Reset Link',
        html_content=f'Click the link to reset your password: <a href="{reset_link}">{reset_link}</a><p>This link will expire in 15 minutes.</p>'
    )
    try:
        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        sg.send(message)
    except Exception as e:
        print(f"Error sending password reset email: {e}")

    return {"message": "If an account with that email exists, a password reset link has been sent."}


@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    now = datetime.now(timezone.utc)
    
    user = await db.users.find_one({
        "reset_token": request.token,
        "reset_token_expires_at": {"$gt": now}
    })

    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")

    new_hashed_password = hash_password(request.new_password)
    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {"hashed_password": new_hashed_password},
            "$unset": {"reset_token": "", "reset_token_expires_at": ""}
        }
    )

    return {"message": "Password has been reset successfully. You can now log in."}

