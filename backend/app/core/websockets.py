
from fastapi import WebSocket
from typing import Dict, List

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        print(f"✅ WebSocket connected for user: {user_id}")
        print(f"Total connections: {len(self.active_connections)}")

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
            print(f"❌ WebSocket disconnected for user: {user_id}")
            print(f"Total connections: {len(self.active_connections)}")

    async def send_personal_message(self, message: str, user_id: str):
        print(f"Attempting to send message to user: {user_id}")
        if user_id in self.active_connections:
            print(f"   - User found. Sending message.")
            websocket = self.active_connections[user_id]
            await websocket.send_text(message)
        else:
            print(f"   - ‼️ ERROR: User {user_id} not found in active connections.")
            print(f"   - Active connections are for users: {list(self.active_connections.keys())}")


manager = ConnectionManager()