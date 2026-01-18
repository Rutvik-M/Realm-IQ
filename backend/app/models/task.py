from pydantic import ConfigDict, BaseModel, Field
from datetime import datetime
from typing import Optional, Annotated, List
from enum import Enum
from pydantic.functional_validators import BeforeValidator
from bson import ObjectId
from uuid import UUID
# This PyObjectId type is the key to telling Pydantic how to handle MongoDB's ObjectId
# It will always convert any input to a string, which is what we need for JSON serialization.
PyObjectId = Annotated[str, BeforeValidator(str)]


class TaskFile(BaseModel):
    id: str # A unique ID for each file
    file_path: str
    original_filename: str
    uploaded_by: PyObjectId
    timestamp: datetime


class CommentBase(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)

class CommentCreate(CommentBase):
    pass

class CommentOut(CommentBase):
    user_id: PyObjectId
    user_name: str
    timestamp: datetime


class TaskStatus(str, Enum):
    PENDING = "Pending"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"

class TaskBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    description: str = Field(..., max_length=500)
    due_date: datetime
    # priority: TaskPriority = TaskPriority.MEDIUM # <-- DELETE THIS LINE
    report_path: Optional[str] = None
    admin_comment: Optional[str] = None
    comments: List[CommentOut] = []
    files: List[TaskFile] = []

class TaskCreate(TaskBase):
    #staff_id: str
    assignee_id: str

# --- THE DEFINITIVE FIX IS IN THIS MODEL ---
# By using the PyObjectId type hint, we ensure that when Pydantic creates the response,
# it will automatically call `str()` on the ObjectId values from the database.
class TaskOut(TaskBase):
    id: PyObjectId = Field(alias="_id")
    #staff_id: PyObjectId 
    assignee_id: PyObjectId 
    #admin_id: PyObjectId 
    creator_id: PyObjectId
    status: TaskStatus
    assigned_date: datetime

    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
    )


class TaskUpdate(BaseModel):
    status: Optional[TaskStatus] = None
    description: Optional[str] = Field(None, max_length=500)

    model_config = ConfigDict(
        extra='forbid', # Prevents users from trying to update other fields
    )