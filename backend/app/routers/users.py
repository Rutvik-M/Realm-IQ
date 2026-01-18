from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile
from typing import List
from pydantic import BaseModel
from bson import ObjectId

from app.core.security import get_current_user, get_current_admin_user, verify_password, hash_password, get_current_staff_user
from app.models.user import UserOut, UserUpdate
from app.models.task import TaskOut
from app.core.database import db
from app.core.firebase_storage import upload_file, delete_file # 1. Import delete_file helper

router = APIRouter()

# --- Pydantic model for password change, kept here for simplicity ---
class PasswordChange(BaseModel):
    current_password: str
    new_password: str

# --- User and Staff Management Endpoints ---

@router.get("/me", response_model=UserOut)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    """
    Get the current authenticated user's details.
    """
    return current_user

@router.get("/staff", response_model=List[UserOut])
async def get_all_staff(admin_user: dict = Depends(get_current_admin_user)):
    """
    Get a list of all users with the 'staff' role.
    """
    staff_users = await db.users.find({"role": "staff"}).to_list(length=None)
    return staff_users

@router.get("/all", response_model=List[UserOut])
async def get_all_manageable_users(admin_user: dict = Depends(get_current_admin_user)):
    """
    Get a list of all users, excluding the current admin.
    """
    all_users = await db.users.find({"_id": {"$ne": admin_user["_id"]}}).to_list(length=None)
    return all_users

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(user_id: str, admin: dict = Depends(get_current_admin_user)):
    """
    Delete a user and their associated profile photo from Firebase.
    """
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail=f"Invalid user ID format: {user_id}")
    
    user_oid = ObjectId(user_id)
    user_to_delete = await db.users.find_one({"_id": user_oid})

    if not user_to_delete:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user_to_delete["_id"] == admin["_id"]:
        raise HTTPException(status_code=400, detail="Admins cannot delete their own account.")

    # --- THIS IS THE NEW LOGIC ---
    # 2. Delete the user's profile photo from Firebase if it exists
    if user_to_delete.get("profile_photo_path"):
        delete_file(user_to_delete["profile_photo_path"])

    # Delete the user from the database
    await db.users.delete_one({"_id": user_oid})
    
    return None

@router.put("/{user_id}", response_model=UserOut)
async def update_user_by_admin(user_id: str, user_update_data: UserUpdate, admin: dict = Depends(get_current_admin_user)):
    """
    Update a user's details by an admin.
    """
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail=f"Invalid user ID format: {user_id}")
    
    user_oid = ObjectId(user_id)
    update_data = user_update_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided.")

    if "email" in update_data:
        existing_user = await db.users.find_one({"email": update_data["email"]})
        if existing_user and existing_user["_id"] != user_oid:
            raise HTTPException(status_code=400, detail="This email is already registered.")

    update_result = await db.users.update_one({"_id": user_oid}, {"$set": update_data})
    if update_result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
        
    return await db.users.find_one({"_id": user_oid})

# --- Profile Page Endpoints (/me/* and /{user_id}/*) ---

@router.get("/me/stats")
async def get_my_stats(current_user: dict = Depends(get_current_user)):
    """
    Get performance statistics for the currently logged-in user.
    """
    user_id = current_user["_id"]
    total_tasks = await db.tasks.count_documents({"staff_id": user_id})
    completed_tasks = await db.tasks.count_documents({"staff_id": user_id, "status": "Completed"})
    return {"total_tasks": total_tasks, "completed_tasks": completed_tasks}

@router.post("/me/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_my_password(password_data: PasswordChange, current_user: dict = Depends(get_current_user)):
    """
    Change the current user's password.
    """
    if not verify_password(password_data.current_password, current_user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Incorrect current password")
        
    new_hashed_password = hash_password(password_data.new_password)
    await db.users.update_one({"_id": current_user["_id"]}, {"$set": {"hashed_password": new_hashed_password}})
    return None

@router.post("/me/upload-photo", response_model=UserOut)
async def upload_my_profile_photo(current_user: dict = Depends(get_current_user), file: UploadFile = File(...)):
    """
    Upload a profile photo for the current user to Firebase Storage.
    """
    photo_url = upload_file(file, folder="profile_photos")
    await db.users.update_one({"_id": current_user["_id"]}, {"$set": {"profile_photo_path": photo_url}})
    return await db.users.find_one({"_id": current_user["_id"]})


@router.get("/students", response_model=List[UserOut])
async def get_all_students(staff_user: dict = Depends(get_current_staff_user)):
    """
    Get a list of all users with the 'student' role.
    """
    student_users = await db.users.find({"role": "student"}).to_list(length=None)
    return student_users

@router.get("/{user_id}", response_model=UserOut)
async def get_user_by_id(user_id: str, current_user: dict = Depends(get_current_user)):
    """
    Get a specific user's profile details by their ID.
    """
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="Invalid user ID format")
    
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.get("/{user_id}/tasks", response_model=List[TaskOut])
async def get_tasks_for_user(user_id: str, admin: dict = Depends(get_current_admin_user)):
    """
    Get all tasks assigned to a specific user.
    Only accessible by admins.
    """
    if not ObjectId.is_valid(user_id):
        raise HTTPException(status_code=400, detail="Invalid user ID format")
        
    user_oid = ObjectId(user_id)
    
    # --- THIS IS THE FIX ---
    # We now search by 'assignee_id' instead of 'staff_id'
    tasks_cursor = db.tasks.find({"assignee_id": user_oid})
    tasks = await tasks_cursor.to_list(length=None) # Get all tasks
    
    return tasks


