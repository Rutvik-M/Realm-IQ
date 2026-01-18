from fastapi import APIRouter, Depends, status, HTTPException
from typing import List
from datetime import datetime, timezone
import uuid
from app.core.database import db
from app.core.security import get_current_user, get_current_admin_user
from app.core.notifications import create_and_send_notification
from app.models.fee import FeeCreate, FeeOut, FeeStatus
from bson import ObjectId

router = APIRouter()

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_fee_request(
    fee_data: FeeCreate,
    admin: dict = Depends(get_current_admin_user)
):
    """
    Allows an admin to create a new fee and assign it to one or more students.
    """
    fees_to_insert = []
    now = datetime.now(timezone.utc)

    for student_id_str in fee_data.student_ids:
        if not ObjectId.is_valid(student_id_str):
            continue
            
        student_oid = ObjectId(student_id_str)

        fee_doc = {
            "title": fee_data.title,
            "amount": fee_data.amount,
            "due_date": fee_data.due_date,
            "student_id": student_oid,
            "admin_id": admin["_id"],
            "status": FeeStatus.PENDING,
            "created_at": now
        }
        fees_to_insert.append(fee_doc)
        
        message = f"New fee posted: '{fee_data.title}' for ${fee_data.amount}."
        await create_and_send_notification(student_oid, message, link="/my-fees")

    if not fees_to_insert:
        raise HTTPException(status_code=400, detail="No valid students provided.")

    await db.fees.insert_many(fees_to_insert)
    
    return {"message": f"Fee request '{fee_data.title}' assigned to {len(fees_to_insert)} student(s)."}


@router.get("/my-fees", response_model=List[FeeOut])
async def get_my_fees(current_user: dict = Depends(get_current_user)):
    """
    Fetches all fees (paid and pending) for the currently logged-in user.
    """
    print("--- USING NEW CODE V3 ---")  # <-- New print statement

    fees_list = await db.fees.find(
        {"student_id": current_user["_id"]}
    ).sort("created_at", -1).to_list(length=None)

    # --- THIS IS THE NEW MANUAL FIX ---
    processed_fees = []
    for fee in fees_list:
        fee["id"] = fee["_id"]  # Manually create the 'id' field
        processed_fees.append(FeeOut(**fee))
    # --------------------------------

    return processed_fees


@router.get("/all", response_model=List[FeeOut])
async def get_all_fees(admin: dict = Depends(get_current_admin_user)):
    """
    Fetches all fees for all students (Admin only).
    """
    fees_cursor = await db.fees.find().sort("created_at", -1).to_list(length=None)
    
    # --- APPLY MANUAL FIX HERE TOO ---
    processed_fees = []
    for fee in fees_cursor:
        fee["id"] = fee["_id"]  # Manually create the 'id' field
        processed_fees.append(FeeOut(**fee))
    # -------------------------------
    
    return processed_fees


@router.post("/{fee_id}/mock-payment", response_model=FeeOut)
async def mock_payment_for_fee(
    fee_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Simulates a successful payment by marking a fee as 'Paid'.
    """
    if not ObjectId.is_valid(fee_id):
        raise HTTPException(status_code=400, detail="Invalid Fee ID")
    
    fee_oid = ObjectId(fee_id)
    
    fee = await db.fees.find_one({
        "_id": fee_oid,
        "student_id": current_user["_id"]
    })

    if not fee:
        raise HTTPException(status_code=404, detail="Fee not found or you do not have permission")

    if fee["status"] == FeeStatus.PAID:
        raise HTTPException(status_code=400, detail="This fee has already been paid.")

    await db.fees.update_one(
        {"_id": fee_oid},
        {"$set": {"status": FeeStatus.PAID, "payment_id": f"mock_payment_{uuid.uuid4()}"}}
    )
    
    print(f"Mock Payment successful! Fee ID {fee_id} marked as PAID.")
    
    # --- THIS IS THE FIX ---
    # Manually parse the updated doc through FeeOut before returning
    updated_fee_doc = await db.fees.find_one({"_id": fee_oid})
    updated_fee_doc["id"] = updated_fee_doc["_id"]
    return FeeOut(**updated_fee_doc)