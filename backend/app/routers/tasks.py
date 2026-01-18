from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile
from typing import List, Optional
from pydantic import BaseModel
import json
import uuid
from datetime import datetime, timezone

from app.core.database import db
from app.core.security import get_current_user, get_current_admin_user, get_current_staff_user
from app.models.task import TaskCreate, TaskOut, TaskUpdate, CommentCreate
from app.core.websockets import manager
from app.core.notifications import create_and_send_notification
from app.core.firebase_storage import upload_file, delete_file # Import Firebase helpers
from bson import ObjectId

router = APIRouter()

# Pydantic model for the review endpoint, kept here for simplicity
class TaskReviewIn(BaseModel):
    status: str
    comment: Optional[str] = None

# --- Task Creation and Basic Retrieval ---

@router.post("/", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(task_in: TaskCreate, admin: dict = Depends(get_current_admin_user)):
    """
    Create a new task. Only accessible by admin users.
    """
    if not ObjectId.is_valid(task_in.assignee_id):
        raise HTTPException(status_code=400, detail="Invalid staff_id format.")
        
    assignee_user_oid = ObjectId(task_in.assignee_id) # <-- Renamed
    assignee_user = await db.users.find_one({"_id": assignee_user_oid}) # <-- Renamed
    if not assignee_user:
        raise HTTPException(status_code=404, detail="Assignee user not found")

    new_task_data = task_in.model_dump()
    new_task_doc = {
        **new_task_data,
        "assignee_id": assignee_user_oid, # <-- Renamed
        "creator_id": admin["_id"],     # <-- Renamed
        "status": "Pending",
        "assigned_date": datetime.now(timezone.utc),
        "comments": [],
        "files": []
    }
    result = await db.tasks.insert_one(new_task_doc)
    created_task = await db.tasks.find_one({"_id": result.inserted_id})

    # Send real-time notification to staff
    message = f"Admin '{admin['full_name']}' assigned you a new task: '{created_task['title']}'."
    await create_and_send_notification(assignee_user_oid, message, link="/dashboard")
    
    return created_task

@router.get("/assigned", response_model=List[TaskOut])
async def get_assigned_tasks(current_user: dict = Depends(get_current_user)):
    user_oid = current_user["_id"]
    # This query is now perfect. It finds tasks where the user is the assignee,
    # which works for both staff (assigned by admin) and students (assigned by staff).
    tasks = await db.tasks.find({"assignee_id": user_oid}).to_list(length=None) # <-- Renamed
    return tasks

@router.get("/all", response_model=List[TaskOut])
async def get_all_tasks_by_admin(admin: dict = Depends(get_current_admin_user)):
    """
    Get a list of all tasks in the system for an admin.
    """
    all_tasks = await db.tasks.find().to_list(length=None)
    return all_tasks

@router.get("/filter/", response_model=List[TaskOut])
async def get_filtered_tasks(status: Optional[str] = None, admin: dict = Depends(get_current_admin_user)):
    """
    Get a list of tasks, optionally filtered by status, for an admin.
    """
    query = {}
    if status and status in ["Pending", "In Progress", "Completed"]:
        query["status"] = status
    tasks = await db.tasks.find(query).to_list(length=None)
    return tasks

# --- Task Modification Endpoints ---

@router.patch("/{task_id}", response_model=TaskOut)
async def update_task_status(task_id: str, task_update: TaskUpdate, current_user: dict = Depends(get_current_user)):
    """
    Allows a staff member to update the status of their own task.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")

    task_oid = ObjectId(task_id)
    task = await db.tasks.find_one({"_id": task_oid})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task["assignee_id"] != current_user["_id"]:
        raise HTTPException(status_code=403, detail="You do not have permission to update this task.")

    update_data = task_update.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No update data provided.")

    await db.tasks.update_one({"_id": task_oid}, {"$set": update_data})
    updated_task = await db.tasks.find_one({"_id": task_oid})

    # Notify admin of the update
    creator_id = updated_task.get('creator_id') # <-- Renamed
    if creator_id and "status" in update_data:
        new_status = update_data["status"]
        notif_message = f"Staff '{current_user['full_name']}' updated status of '{updated_task['title']}' to '{new_status}'."
        await create_and_send_notification(creator_id, notif_message, link="/manage-tasks")
        
        # Send live update signal
        serialized_task = TaskOut(**updated_task)
        ws_message = {"type": "TASK_UPDATED", "payload": serialized_task.model_dump()}
        await manager.send_personal_message(json.dumps(ws_message, default=str), str(creator_id))

    return updated_task

@router.put("/{task_id}", response_model=TaskOut)
async def update_task_by_admin(task_id: str, task_update_data: TaskCreate, admin: dict = Depends(get_current_admin_user)):
    """
    Allows an admin to update any detail of a task.
    """
    if not ObjectId.is_valid(task_id) or not ObjectId.is_valid(task_update_data.staff_id):
        raise HTTPException(status_code=400, detail="Invalid task or staff ID format.")

    staff_user_oid = ObjectId(task_update_data.staff_id)
    if not await db.users.find_one({"_id": staff_user_oid}):
        raise HTTPException(status_code=404, detail="Assigned staff user not found")

    update_data = {
        "title": task_update_data.title,
        "description": task_update_data.description,
        "due_date": task_update_data.due_date,
        "staff_id": staff_user_oid,
    }
    update_result = await db.tasks.update_one({"_id": ObjectId(task_id)}, {"$set": update_data})

    if update_result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
        
    return await db.tasks.find_one({"_id": ObjectId(task_id)})

@router.patch("/{task_id}/review", response_model=TaskOut)
async def review_task(
    task_id: str,
    review_data: TaskReviewIn,
    current_user: dict = Depends(get_current_user) # 1. Use the general dependency
):
    """
    Allows an Admin OR the task's Staff creator to review a task,
    change its status, and add a comment.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")

    task_oid = ObjectId(task_id)
    task = await db.tasks.find_one({"_id": task_oid})
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # --- 2. New Security Check ---
    is_admin = current_user.get("role") == "admin"
    is_creator = task.get("creator_id") == current_user.get("_id")

    if not is_admin and not is_creator:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to review this task."
        )
    
    # --- 3. Rest of the function ---
    update_data = {
        "status": review_data.status,
        "admin_comment": review_data.comment
    }
    
    await db.tasks.update_one({"_id": task_oid}, {"$set": update_data})
    updated_task = await db.tasks.find_one({"_id": task_oid})
    
    # 4. Notify the assignee (the student)
    message = f"Your task '{updated_task['title']}' has been reviewed by {current_user['full_name']}."
    assignee_id = updated_task['assignee_id']
    await create_and_send_notification(assignee_id, message, link="/dashboard")

    return updated_task

# --- File Management Endpoints (Using Firebase) ---

@router.post("/{task_id}/files", response_model=TaskOut)
async def upload_files_for_task(task_id: str, files: List[UploadFile] = File(...), current_user: dict = Depends(get_current_user)):
    """
    Uploads one or more files for a task to Firebase Storage.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")
    task_oid = ObjectId(task_id)

    file_documents = []
    for file in files:
        file_url = upload_file(file, folder="task_reports")
        file_doc = {
            "id": str(uuid.uuid4()),
            "file_path": file_url,
            "original_filename": file.filename,
            "uploaded_by": current_user["_id"],
            "timestamp": datetime.now(timezone.utc)
        }
        file_documents.append(file_doc)

    await db.tasks.update_one({"_id": task_oid}, {"$push": {"files": {"$each": file_documents}}})
    updated_task = await db.tasks.find_one({"_id": task_oid})
    
    # Notify admin of the upload
    admin_id = updated_task.get('admin_id')
    if admin_id:
        notif_message = f"Staff '{current_user['full_name']}' submitted {len(files)} file(s) for task: '{updated_task['title']}'."
        await create_and_send_notification(admin_id, notif_message, link="/manage-tasks")
        
        # Send live update signal
        serialized_task = TaskOut(**updated_task)
        ws_message = {"type": "TASK_UPDATED", "payload": serialized_task.model_dump()}
        await manager.send_personal_message(json.dumps(ws_message, default=str), str(admin_id))
        
    return updated_task

@router.delete("/{task_id}/files/{file_id}", response_model=TaskOut)
async def delete_task_file_by_admin(task_id: str, file_id: str, admin: dict = Depends(get_current_admin_user)):
    """
    Deletes a specific file attached to a task from Firebase Storage.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")
    
    task_oid = ObjectId(task_id)
    task = await db.tasks.find_one({"_id": task_oid, "files.id": file_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task or file not found")

    file_to_delete = next((f for f in task.get("files", []) if f["id"] == file_id), None)
    
    if file_to_delete and file_to_delete.get("file_path"):
        delete_file(file_to_delete["file_path"])

    await db.tasks.update_one({"_id": task_oid}, {"$pull": {"files": {"id": file_id}}})
    return await db.tasks.find_one({"_id": task_oid})

# --- Comment Management Endpoints ---

@router.post("/{task_id}/comments", response_model=TaskOut)
async def create_comment_for_task(task_id: str, comment_in: CommentCreate, current_user: dict = Depends(get_current_user)):
    """
    Adds a comment to a task and notifies the other participant.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")

    task_oid = ObjectId(task_id)
    task = await db.tasks.find_one({"_id": task_oid})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    comment = {
        "user_id": current_user["_id"], "user_name": current_user["full_name"],
        "text": comment_in.text, "timestamp": datetime.now(timezone.utc)
    }
    await db.tasks.update_one({"_id": task_oid}, {"$push": {"comments": comment}})
    
    # Notify the other user of the new comment
    current_user_id = current_user["_id"]
    admin_id = task.get("admin_id")
    staff_id = task.get("staff_id")
    target_user_id = None
    if current_user_id == admin_id and staff_id: target_user_id = staff_id
    elif current_user_id == staff_id and admin_id: target_user_id = admin_id
    if target_user_id:
        ws_message = {"type": "NEW_COMMENT", "task_id": task_id}
        await manager.send_personal_message(json.dumps(ws_message), str(target_user_id))

    return await db.tasks.find_one({"_id": task_oid})

@router.delete("/{task_id}/comments", response_model=TaskOut)
async def clear_task_comments_by_admin(task_id: str, admin: dict = Depends(get_current_admin_user)):
    """
    Clears all comments from a task's discussion thread.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")
    
    update_result = await db.tasks.update_one({"_id": ObjectId(task_id)}, {"$set": {"comments": []}})
    if update_result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return await db.tasks.find_one({"_id": ObjectId(task_id)})

# --- Admin-only Task Deletion ---

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task_by_admin(task_id: str, admin: dict = Depends(get_current_admin_user)):
    """
    Deletes a task by its ID, including all associated files in Firebase.
    """
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID format")
    
    task_oid = ObjectId(task_id)
    task_to_delete = await db.tasks.find_one({"_id": task_oid})

    if task_to_delete:
        # Delete all associated files from Firebase Storage
        for file_doc in task_to_delete.get("files", []):
            if file_doc.get("file_path"):
                delete_file(file_doc["file_path"])
    
    delete_result = await db.tasks.delete_one({"_id": task_oid})
    if delete_result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return None


@router.post("/assign-to-student", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_student_task(
    task_in: TaskCreate,
    staff_user: dict = Depends(get_current_staff_user) # 2. Use the new dependency
):
    """
    Allows a Staff member (Teacher) to create a new task 
    and assign it to a Student.
    """
    # 3. Validate that the assignee is a student
    if not ObjectId.is_valid(task_in.assignee_id):
        raise HTTPException(status_code=400, detail="Invalid student ID format.")
        
    student_user_oid = ObjectId(task_in.assignee_id)
    student_user = await db.users.find_one({"_id": student_user_oid})

    if not student_user or student_user.get("role") != "student":
        raise HTTPException(status_code=404, detail="Assignee must be a valid student.")

    # 4. Create the task, with the staff member as the creator
    new_task_data = task_in.model_dump()
    new_task_doc = {
        **new_task_data,
        "assignee_id": student_user_oid,
        "creator_id": staff_user["_id"], # The staff member is the creator
        "status": "Pending",
        "assigned_date": datetime.now(timezone.utc),
        "comments": [],
        "files": []
    }
    
    result = await db.tasks.insert_one(new_task_doc)
    created_task = await db.tasks.find_one({"_id": result.inserted_id})

    # 5. Notify the student
    message = f"{staff_user['full_name']} assigned you a new task: '{created_task['title']}'."
    await create_and_send_notification(student_user_oid, message, link="/dashboard")
    
    return created_task



@router.get("/created-by-me", response_model=List[TaskOut])
async def get_my_created_tasks(
    current_user: dict = Depends(get_current_user)
):
    """
    Get all tasks created by the currently logged-in user.
    This is for Staff to see the tasks they've assigned to students.
    """
    user_oid = current_user["_id"]
    tasks = await db.tasks.find({"creator_id": user_oid}).to_list(length=None)
    return tasks