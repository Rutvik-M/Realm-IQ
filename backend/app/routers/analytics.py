from fastapi import APIRouter, Depends
from app.core.database import db
from app.core.security import get_current_admin_user
from app.models.fee import FeeStatus

router = APIRouter()

@router.get("/summary", dependencies=[Depends(get_current_admin_user)])
async def get_analytics_summary():
    """
    Provides a summary of task analytics.
    - Total number of tasks.
    - Count of tasks by their current status.
    Accessible only by admin users.
    """
    pipeline = [
        {
            "$group": {
                "_id": "$status",
                "count": {"$sum": 1}
            }
        }
    ]
    
    tasks_by_status_cursor = db.tasks.aggregate(pipeline)
    
    tasks_by_status = {}
    total_tasks = 0
    
    async for doc in tasks_by_status_cursor:
        status = doc["_id"]
        count = doc["count"]
        tasks_by_status[status] = count
        total_tasks += count

    all_statuses = ["Pending", "In Progress", "Completed"]
    for status in all_statuses:
        if status not in tasks_by_status:
            tasks_by_status[status] = 0
            
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status
    }


@router.get("/staff-performance", dependencies=[Depends(get_current_admin_user)])
async def get_staff_performance():
    """
    Provides a summary of performance for each staff member.
    """
    pipeline = [
        # --- THIS IS THE FIX ---
        # Stage 1: Group tasks by the new 'assignee_id' field
        {
            "$group": {
                "_id": "$assignee_id",  # <-- Was 'staff_id'
                "total_tasks": {"$sum": 1},
                "completed_tasks": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "Completed"]}, 1, 0]
                    }
                }
            }
        },
        # Stage 2: Join with the users collection to get user details
        {
            "$lookup": {
                "from": "users",
                "localField": "_id",
                "foreignField": "_id",
                "as": "user_details"
            }
        },
        # Stage 3: Deconstruct the user_details array
        {
            "$unwind": "$user_details"
        },
        
        # Stage 4: Filter to *only* show users with the "staff" role
        {
            "$match": {"user_details.role": "staff"}
        },

        # Stage 5: Reshape the output document
        {
            "$project": {
                "_id": 0,
                "staff_id": {"$toString": "$_id"},
                "full_name": "$user_details.full_name",
                "email": "$user_details.email",
                "total_tasks": "$total_tasks",
                "completed_tasks": "$completed_tasks"
            }
        }
    ]
    
    performance_data = await db.tasks.aggregate(pipeline).to_list(length=None)
    
    return performance_data


@router.get("/fee-status-by-student", dependencies=[Depends(get_current_admin_user)])
async def get_fee_status_by_student():
    """
    Aggregates fee information for all students.
    Returns a list of students with their total pending/paid amounts.
    """
    pipeline = [
        # 1. Start with all users and filter for students
        {
            "$match": {"role": "student"}
        },
        # 2. Join with the 'fees' collection
        {
            "$lookup": {
                "from": "fees",
                "localField": "_id",
                "foreignField": "student_id",
                "as": "fees"
            }
        },
        # 3. Deconstruct the fees array (if any)
        {
            "$unwind": {
                "path": "$fees",
                "preserveNullAndEmptyArrays": True # Keep students even if they have 0 fees
            }
        },
        # 4. Group by student and calculate their fee totals
        {
            "$group": {
                "_id": "$_id",
                "full_name": {"$first": "$full_name"},
                "email": {"$first": "$email"},
                "total_pending_amount": {
                    "$sum": {
                        "$cond": [{"$eq": ["$fees.status", FeeStatus.PENDING]}, "$fees.amount", 0]
                    }
                },
                "total_paid_amount": {
                    "$sum": {
                        "$cond": [{"$eq": ["$fees.status", FeeStatus.PAID]}, "$fees.amount", 0]
                    }
                },
                "pending_fees_count": {
                    "$sum": {
                        "$cond": [{"$eq": ["$fees.status", FeeStatus.PENDING]}, 1, 0]
                    }
                }
            }
        },
        # 5. Project a clean output
        {
            "$project": {
                "_id": 0,
                "student_id": {"$toString": "$_id"},
                "full_name": "$full_name",
                "email": "$email",
                "total_pending_amount": "$total_pending_amount",
                "total_paid_amount": "$total_paid_amount",
                "pending_fees_count": "$pending_fees_count"
            }
        },
        # 6. Sort by students who owe the most
        {
            "$sort": {"total_pending_amount": -1}
        }
    ]
    
    student_fee_data = await db.users.aggregate(pipeline).to_list(length=None)
    return student_fee_data
