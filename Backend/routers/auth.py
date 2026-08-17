"""
auth.py

Last Edited: 4/3/2026
Developers: Leo Plute
Description: User authentication endpoints including signup, login, logout,
             and profile picture updates. Handles Supabase Auth integration
             and file storage for profile pictures.
"""

from fastapi import APIRouter, UploadFile, File, Header, HTTPException, Depends
from supabase import Client
from config.database import get_supabase_client
from security import get_current_user

router = APIRouter()
    
'''
Update a user's profile picture in storage and database
Validates file type and size, uploads to Supabase storage, and updates users table with new URL

@param user_id: The UUID of the user updating their profile picture
@param file: Image file to use as new profile picture (JPEG, PNG, or WebP)
@return: Dictionary with success status and new profile picture URL on success; error message on failure
'''
@router.post("/updatePFP", status_code=204) # status_code 204 = success, no content. we dont use anything sent back
async def userUpdateProfilePic(
    file: UploadFile = File(...),
    authorization: str = Header(...),
    supabase: Client = Depends(get_supabase_client),
    user = Depends(get_current_user)
):

    allowed_types = ["image/jpeg", "image/png", "image/webp"]
    max_size = 5 * 1024 * 1024  # 5MB

    #1 Validate file type
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="File must be .jpeg, .png, or .webp")

    #2 Validate size
    fileBytes = await file.read()
    if len(fileBytes) > max_size:
        raise HTTPException(status_code=400, detail="File must be smaller than 5MB")


    #3 Make storage path
    #extension = file.filename.split(".")[-1].lower()
    path = f"{user.id}.png"

    #4 Upload to supabase storage
    try:
        # Attempt delete, ignore if file doesn't exist
        supabase.storage.from_("profile_pics").remove([path])
        
        supabase.storage.from_("profile_pics").upload(
            path,
            fileBytes,
            file_options={"content-type": file.content_type, "upsert": "true"}
        )
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error during supabase file storage. Error: {e}")

    #5 Get the URL in the storage
    public_url = supabase.storage.from_("profile_pics").get_public_url(path)
    public_url = public_url.replace(".co//", ".co/").rstrip("?")
    print(f"DEBUG public_url: {public_url}")

    #6 Update the users table w/ new pfp url
    try:
        result = supabase.table("users").update({"profile_pic_url": public_url}).eq("user_id", user.id).execute()
        print(f"DEBUG db update result: {result.data}")
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error during supabase db update")
    
    try:
        user_row = supabase.table("users").select("role").eq("user_id", user.id).single().execute()
        if user_row.data and user_row.data.get("role") == "manufacturer":

            # Get the manufacturer_id from user_manufacturers junction table
            link = supabase.table("user_manufacturers").select("manufacturer_id").eq("user_id", user.id).single().execute()
            if link.data:
                manufacturer_id = link.data["manufacturer_id"]
                extension = file.filename.split(".")[-1].lower()
                logo_path = f"{manufacturer_id}.{extension}"

                old_manufacturer = supabase.table("manufacturers").select("logo_extension").eq("manufacturer_id", manufacturer_id).single().execute()
                if old_manufacturer.data and old_manufacturer.data.get("logo_extension"):
                    old_logo_path = f"{manufacturer_id}.{old_manufacturer.data['logo_extension']}"
                    supabase.storage.from_("manufacturer-logos").remove([old_logo_path])

                # Upload to manufacturer-logos bucket
                supabase.storage.from_("manufacturer-logos").remove([logo_path])
                supabase.storage.from_("manufacturer-logos").upload(
                    logo_path,
                    fileBytes,
                    file_options={"content-type": file.content_type, "upsert": "true"}
                )

                # Update logo_extension on manufacturers table
                supabase.table("manufacturers").update(
                    {"logo_extension": extension}
                ).eq("manufacturer_id", manufacturer_id).execute()

    except Exception as e:
        # Don't block the response — pfp already updated successfully
        print(f"Manufacturer logo sync error: {e}")
    
    return

    