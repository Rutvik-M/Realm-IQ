from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from contextlib import asynccontextmanager
from app.routers import auth, users, tasks, analytics, search, notifications, meetings, fees
from app.core.database import connect_to_mongo, close_mongo_connection
from fastapi.middleware.cors import CORSMiddleware
from app.core.websockets import manager
from app.core.firebase_setup import init_firebase
from apscheduler.schedulers.asyncio import AsyncIOScheduler # 1. Import scheduler
from app.core.scheduler import check_due_dates # 2. Import our job function

# --- 3. Define the new Lifespan Manager ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Code to run on startup:
    scheduler = AsyncIOScheduler()
    # Schedule the job to run every hour (you can change 'hours=1' to 'minutes=1' for testing)
    scheduler.add_job(check_due_dates, 'interval', hours=1)
    scheduler.start()
    
    await connect_to_mongo()
    init_firebase()
    print("🚀 Application startup complete. Scheduler is running.")
    
    yield # The application runs here
    
    # Code to run on shutdown:
    scheduler.shutdown()
    await close_mongo_connection()
    print("🔌 Application shutdown complete.")

# --- 4. Pass the lifespan manager to the FastAPI app ---
app = FastAPI(title="Realm IQ API", lifespan=lifespan)

# --- CORS Middleware ---
origins = [
    "http://localhost:5173",
    "http://localhost:3000",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- API Routers ---
@app.get("/", tags=["Root"])
async def read_root():
    return {"message": "Welcome to the Realm IQ API!"}

app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/users", tags=["Users"])
app.include_router(tasks.router, prefix="/tasks", tags=["Tasks"]) 
app.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
app.include_router(search.router, prefix="/search", tags=["Search"])
app.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
app.include_router(meetings.router, prefix="/meetings", tags=["Meetings"])
app.include_router(fees.router, prefix="/fees", tags=["Fees"])


@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    """
    Handles WebSocket connections for real-time notifications.
    """
    await manager.connect(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(user_id)