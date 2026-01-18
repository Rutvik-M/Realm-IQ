# In app/routers/notifications.py
from fastapi import APIRouter, Depends, status
from app.core.database import db
from app.core.security import get_current_user
from app.models.notification import Notification
from typing import List

router = APIRouter()

@router.get("/", response_model=List[Notification])
async def get_my_notifications(current_user: dict = Depends(get_current_user)):
    """
    Fetch all notifications for the current user, newest first.
    """
    notifications = await db.notifications.find(
        {"user_id": current_user["_id"]}
    ).sort("timestamp", -1).to_list(length=100)
    return notifications

@router.post("/mark-as-read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_notifications_as_read(current_user: dict = Depends(get_current_user)):
    """
    Mark all unread notifications for the current user as read.
    """
    await db.notifications.update_many(
        {"user_id": current_user["_id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    return None


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_my_notifications(current_user: dict = Depends(get_current_user)):
    """
    Delete all notifications for the current user.
    """
    await db.notifications.delete_many({"user_id": current_user["_id"]})
    return None