# In app/core/firebase_storage.py
import uuid
from firebase_admin import storage
from fastapi import UploadFile

def upload_file(file: UploadFile, folder: str) -> str:
    """Uploads a file to Firebase Storage and returns its public URL."""
    bucket = storage.bucket()
    
    # Create a unique filename
    unique_filename = f"{folder}/{uuid.uuid4()}-{file.filename}"
    blob = bucket.blob(unique_filename)
    
    # Upload the file
    blob.upload_from_file(file.file, content_type=file.content_type)
    
    # Make the file publicly accessible
    blob.make_public()
    
    return blob.public_url

def delete_file(file_url: str):
    """Deletes a file from Firebase Storage using its public URL."""
    bucket = storage.bucket()
    
    # Extract the blob name (file path in the bucket) from the URL
    # This is a bit brittle and depends on the URL structure, but works for Firebase
    try:
        blob_name = file_url.split(f"{bucket.name}/")[1].split("?")[0]
        blob = bucket.blob(blob_name)
        if blob.exists():
            blob.delete()
    except Exception as e:
        # Log the error but don't crash the app if file deletion fails
        print(f"Failed to delete file from Firebase: {e}")