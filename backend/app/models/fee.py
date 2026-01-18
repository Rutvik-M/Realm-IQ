from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from typing import Optional, List
from enum import Enum
from bson import ObjectId
from pydantic_core import core_schema

# --- 1. Define the Pydantic v2 compatible ObjectId ---
# This custom type is the key to fixing the 400 error.
class PyObjectId(ObjectId):
    @classmethod
    def __get_pydantic_core_schema__(
        cls, _source_type: any, _handler: any
    ) -> core_schema.CoreSchema:
        """
        Tell Pydantic how to handle this custom ObjectId type.
        - When validating from JSON (a string), convert it to an ObjectId.
        - When validating from Python, check if it's already an ObjectId.
        - When serializing (sending back to frontend), convert it to a string.
        """
        return core_schema.json_or_python_schema(
            json_schema=core_schema.str_schema(),
            python_schema=core_schema.is_instance_schema(ObjectId),
            serialization=core_schema.plain_serializer_function_ser_schema(
                lambda x: str(x)
            ),
        )

# --- 2. Your Fee models ---
class FeeStatus(str, Enum):
    PENDING = "Pending"
    PAID = "Paid"

class FeeBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=100)
    amount: float
    due_date: Optional[datetime] = None

class FeeCreate(BaseModel):
    title: str
    amount: float
    due_date: Optional[datetime] = None
    student_ids: List[str]

class FeeOut(FeeBase):
    # --- THIS IS THE CHANGE ---
    id: PyObjectId  # Remove: Field(alias="_id")
    # --------------------------
    student_id: PyObjectId
    admin_id: PyObjectId
    status: FeeStatus = FeeStatus.PENDING
    created_at: datetime
    payment_id: Optional[str] = None

    model_config = ConfigDict(
        # --- THIS IS THE CHANGE ---
        # populate_by_name=True, # Remove this line
        # --------------------------
        arbitrary_types_allowed=True,
    )