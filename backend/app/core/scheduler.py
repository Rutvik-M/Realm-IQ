# In app/core/scheduler.py
from datetime import datetime, timezone, timedelta
from app.core.database import db
from app.core.notifications import create_and_send_notification

async def check_due_dates():
    """
    Checks for tasks that are due in the next 24 hours and sends reminders.
    """
    print("Scheduler running: Checking for upcoming due dates...")
    now = datetime.now(timezone.utc)
    in_24_hours = now + timedelta(hours=24)

    # Find tasks that are not completed and are due within the next 24 hours
    tasks_cursor = db.tasks.find({
        "status": {"$ne": "Completed"},
        "due_date": {"$gte": now, "$lt": in_24_hours}
    })

    async for task in tasks_cursor:
        staff_id = task.get("staff_id")
        if staff_id:
            # Using date-fns on the frontend will format this nicely
            message = f"Reminder: Your task '{task['title']}' is due soon."
            await create_and_send_notification(staff_id, message, link="/dashboard")
           