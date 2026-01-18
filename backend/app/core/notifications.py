# In app/core/notifications.py
import json
from datetime import datetime, timezone
from app.core.database import db
from app.core.websockets import manager
from bson import ObjectId
from typing import Optional
async def create_and_send_notification(user_id: ObjectId, message: str, link: Optional[str] = None):
    """
    Creates a notification in the DB and sends a real-time message via WebSocket.
    """
    notification_doc = {
        "user_id": user_id,
        "message": message,
        "is_read": False,
        "timestamp": datetime.now(timezone.utc),
        "link": link
    }
    # Insert into the database
    await db.notifications.insert_one(notification_doc)

    # Prepare WebSocket message
    # We convert ObjectId to string for JSON serialization
    notification_doc["_id"] = str(notification_doc["_id"])
    notification_doc["user_id"] = str(notification_doc["user_id"])
    
    websocket_message = {
        "type": "NEW_NOTIFICATION",
        "payload": notification_doc
    }
    
    # Send real-time message
    await manager.send_personal_message(json.dumps(websocket_message, default=str), str(user_id))