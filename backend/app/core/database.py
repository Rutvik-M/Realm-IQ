import motor.motor_asyncio
from app.core.config import settings
import logging

# Setup basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create the client and database object at the module level
# This allows 'db' to be imported by other files.
client = motor.motor_asyncio.AsyncIOMotorClient(settings.MONGO_URI)
db = client[settings.MONGO_DB_NAME]

async def connect_to_mongo():
    """
    Connects to the MongoDB database on application startup.
    This function just verifies the connection.
    """
    logger.info("🔌 Attempting to connect to MongoDB...")
    try:
        # The ismaster command is cheap and does not require auth.
        await client.admin.command('ismaster')
        logger.info("✅ Successfully connected to MongoDB.")
    except Exception as e:
        logger.error(f"❌ Could not connect to MongoDB. Error: {e}")
        raise e

async def close_mongo_connection():
    """
    Closes the MongoDB connection on application shutdown.
    """
    logger.info("🔌 Closing MongoDB connection...")
    client.close()
    logger.info("✅ MongoDB connection closed.")

