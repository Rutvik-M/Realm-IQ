# In app/models/notification.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from app.models.task import PyObjectId # Reuse our helper for ObjectIds

class Notification(BaseModel):
    id: PyObjectId = Field(alias="_id")
    user_id: PyObjectId
    message: str
    is_read: bool = False
    timestamp: datetime
    link: Optional[str] = None # Optional link for navigation

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {
            PyObjectId: str
        }