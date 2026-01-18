# In app/models/meeting.py
from pydantic import BaseModel, Field, HttpUrl
from datetime import datetime
from typing import List
from app.models.task import PyObjectId

class MeetingBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    meeting_url: HttpUrl
    scheduled_for: datetime
    attendees: List[PyObjectId] # List of staff user IDs

class MeetingCreate(MeetingBase):
    pass

class MeetingOut(MeetingBase):
    id: PyObjectId = Field(alias="_id")
    created_by: PyObjectId
    created_at: datetime
    
    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = { PyObjectId: str }