# In app/routers/search.py
from fastapi import APIRouter, Depends, Request
from app.core.database import db
from app.core.security import get_current_admin_user
import re
import asyncio
from app.models.user import UserOut  # <-- Import UserOut
from app.models.task import TaskOut  # <-- Import TaskOut

router = APIRouter()

@router.get("/", dependencies=[Depends(get_current_admin_user)])
async def global_search(query: str):
    """
    Performs a case-insensitive search across users (name, email) and 
    tasks (title, description). Accessible only by admin users.
    """
    if not query:
        return {"users": [], "tasks": []}

    regex_pattern = re.compile(query, re.IGNORECASE)

    async def search_users():
        cursor = db.users.find({
            "$or": [
                {"full_name": {"$regex": regex_pattern}},
                {"email": {"$regex": regex_pattern}}
            ]
        })
        # --- THIS IS THE FIX ---
        # Format each result using the UserOut model
        return [UserOut(**user) for user in await cursor.to_list(length=50)]

    async def search_tasks():
        cursor = db.tasks.find({
            "$or": [
                {"title": {"$regex": regex_pattern}},
                {"description": {"$regex": regex_pattern}}
            ]
        })
        # --- THIS IS THE FIX ---
        # Format each result using the TaskOut model
        return [TaskOut(**task) for task in await cursor.to_list(length=50)]

    user_results, task_results = await asyncio.gather(
        search_users(),
        search_tasks()
    )

    return {"users": user_results, "tasks": task_results}