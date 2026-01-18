from fastapi import APIRouter, Depends, status
from typing import List
from datetime import datetime, timezone, timedelta

from app.core.database import db
from app.core.security import get_current_user, get_current_admin_user
from app.core.notifications import create_and_send_notification
from app.models.meeting import MeetingCreate, MeetingOut
from bson import ObjectId

router = APIRouter()

@router.post("/", response_model=MeetingOut, status_code=status.HTTP_201_CREATED)
async def schedule_meeting(
    meeting_data: MeetingCreate,
    admin: dict = Depends(get_current_admin_user)
):
    """
    Allows an admin to schedule a new meeting and notify attendees.
    """
    meeting_doc = meeting_data.model_dump()
    meeting_doc["meeting_url"] = str(meeting_doc["meeting_url"])
    meeting_doc.update({
        "created_by": admin["_id"],
        "created_at": datetime.now(timezone.utc)
    })
    meeting_doc["attendees"] = [ObjectId(attendee_id) for attendee_id in meeting_doc["attendees"]]

    result = await db.meetings.insert_one(meeting_doc)
    new_meeting = await db.meetings.find_one({"_id": result.inserted_id})

    # --- Notification Logic ---
    now = datetime.now(timezone.utc)
    # Ensure the datetime from the DB is timezone-aware
    scheduled_time_aware = new_meeting["scheduled_for"].replace(tzinfo=timezone.utc)
    is_immediate = (scheduled_time_aware - now) < timedelta(minutes=5)

    for attendee_id in new_meeting["attendees"]:
        # --- THIS IS THE FIX ---
        # The message is now generic. The user will see the exact, correct
        # local time on the "My Meetings" page.
        if is_immediate:
            message = f"Meeting '{new_meeting['title']}' is starting now. Join ASAP!"
        else:
            message = f"New meeting scheduled by {admin['full_name']}: '{new_meeting['title']}'."
        
        await create_and_send_notification(attendee_id, message, link="/my-meetings")

    return new_meeting

@router.get("/my-meetings", response_model=List[MeetingOut])
async def get_my_meetings(current_user: dict = Depends(get_current_user)):
    """
    Fetches all upcoming meetings for the currently logged-in user.
    """
    meetings_cursor = db.meetings.find({
        "attendees": current_user["_id"],
        "scheduled_for": {"$gte": datetime.now(timezone.utc)}
    }).sort("scheduled_for", 1)
    
    return await meetings_cursor.to_list(length=None)

@router.get("/created-by-me", response_model=List[MeetingOut])
async def get_created_meetings(admin: dict = Depends(get_current_admin_user)):
    """
    Fetches all upcoming meetings created by the logged-in admin.
    """
    meetings_cursor = db.meetings.find({
        "created_by": admin["_id"],
        "scheduled_for": {"$gte": datetime.now(timezone.utc)}
    }).sort("scheduled_for", 1)
    
    return await meetings_cursor.to_list(length=None)