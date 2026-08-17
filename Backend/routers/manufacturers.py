"""
manufacturers.py

Last Edited: 3/26/2026
Developers: Leo Plute, Jacob Nguyen
Description: FastAPI endpoints for fetching manufacturer data, including
             list view with ratings and individual manufacturer profiles
             with pricing information.
"""

from fastapi import APIRouter, HTTPException, Query, Header, Depends, UploadFile, File, Form
from pydantic import BaseModel
from supabase import Client
from config.database import get_supabase_client
from security import get_current_user

router = APIRouter()

class ManufacturerCreateRequest(BaseModel):
    """Request model for creating a new manufacturer account"""
    # User ID from Supabase Auth
    user_id: str
    # Page 1 - Account info
    username: str
    email: str
    password: str
    # Page 2 - Manufacturer info
    manufacturer_name: str
    street: str
    city: str
    state: str
    zip: str
    phone: str
    manufacturer_email: str
    contactee: str
    description: str
    # Page 3 - Services
    services: list[int]
    # Page 4 - Product categories
    product_categories: list[int]
    # Page 5 - Price levels and minimums
    price_levels: list[int]
    minimums: list[int]

'''
Fetch all manufacturers with calculated average ratings
Retrieves manufacturer data and computes rating averages from review data

@return: List of manufacturer dictionaries with calculated rating field
'''
@router.get("")
async def list_manufacturers(
    location: str | None = None,
    priceLevel: list[int] | None = Query(None),
    productCategory: list[int] | None = Query(None),
    services: list[int] | None = Query(None),
    moq: int | None = None,
    rating: float | None = None,
    supabase: Client = Depends(get_supabase_client)
):
    """
    Fetch manufacturers with an average rating (if reviews exist).
    """

    try:
        response = supabase.rpc("get_filtered_manufacturers", {
            "p_location": location,
            "p_price_levels": priceLevel or None,
            "p_product_categories": productCategory or None,
            "p_services": services or None,
            "p_moq": moq,
            "p_rating": rating
        }).execute()

        return response.data or []

    except Exception as e:
        print(f"Error grabbing manufacturers - {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch manufacturers: {e}")


@router.get("/locations")
async def get_all_unique_manufacturer_locations(supabase: Client = Depends(get_supabase_client)):
    """
    Fetch all unique locations.
    Returns a list of string as locations.
    """
    try:
        response = supabase.table("manufacturers").select("location").execute()
        
        # Extract unique locations and filter out None/empty values
        locations = set()
        for item in response.data or []:
            location = item.get("location")
            if location:
                locations.add(location)
        
        # Return as sorted list
        return sorted(list(locations))
    except Exception as e:
        print(f"Error fetching locations - {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch locations: {e}")

@router.get("/prices")
async def get_prices(supabase: Client = Depends(get_supabase_client)):
    """
    Fetch all price levels.
    Returns a list of objects with price_id and price_level.
    """
    try:
        response = supabase.table("prices").select("price_id, price_level").execute()

        return response.data or []
    except Exception as e:
        print(f"Error fetching price levels - {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch price levels: {e}")


@router.get("/product-categories")
async def get_product_categories(supabase: Client = Depends(get_supabase_client)):
    """
    Fetch all product categories.
    Returns a list of objects with product_category_id and category_name.
    """
    try:
        response = supabase.table("product_categories").select("product_category_id, category_name").execute()
        return response.data or []
    except Exception as e:
        print(f"Error fetching product categories - {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch product categories: {e}")
    
@router.get("/services")
async def get_services(supabase: Client = Depends(get_supabase_client)):
    """
    Fetch all services.
    Returns a list of objects with service_id and service_name.
    """
    try:
        response = supabase.table("services").select("service_id, service_name").execute()
        return response.data or []
    except Exception as e:
        print(f"Error fetching services - {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch services: {e}")


@router.get("/minimums")
async def get_minimums(supabase: Client = Depends(get_supabase_client)):
    """
    Fetch all minimum order quantities.
    Returns a list of minimum objects with minimum_id and minimum_range.
    """
    try:
        response = supabase.table('minimums').select('minimum_id, minimum_range').execute()
        return response.data or []
    except Exception as e:
        print(f"Error fetching minimums - {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch minimums: {e}")
    

@router.get("/{manufacturer_id}/categories")
async def get_manufacturer_categories(manufacturer_id: str, supabase: Client = Depends(get_supabase_client)):
    junction = supabase.table('manufacturer_categories').select('category_id').eq('manufacturer_id', manufacturer_id).execute()
    if not junction.data:
        return {"categories": []}
    
    category_ids = [item['category_id'] for item in junction.data]
    categories = supabase.table('categories').select('*').in_('category_id', category_ids).execute()
    return {"categories": categories.data}


@router.get("/{manufacturer_id}/services")
async def get_manufacturer_services(manufacturer_id: str, supabase: Client = Depends(get_supabase_client)):
    junction = supabase.table('manufacturer_services').select('service_id').eq('manufacturer_id', manufacturer_id).execute()
    if not junction.data:
        return {"services": []}
    
    service_ids = [item['service_id'] for item in junction.data]
    services = supabase.table('services').select('*').in_('service_id', service_ids).execute()
    return {"services": services.data}


@router.get("/{manufacturer_id}/minimums")
async def get_manufacturer_minimums(manufacturer_id: str, supabase: Client = Depends(get_supabase_client)):
    junction = supabase.table('manufacturer_minimums').select('minimum_id').eq('manufacturer_id', manufacturer_id).execute()
    if not junction.data:
        return {"minimums": []}
    
    minimum_ids = [item['minimum_id'] for item in junction.data]
    minimums = supabase.table('minimums').select('*').in_('minimum_id', minimum_ids).execute()
    return {"minimums": minimums.data}


@router.get("/{manufacturer_id}/products")
async def get_manufacturer_products(manufacturer_id: str, supabase: Client = Depends(get_supabase_client)):
    '''
    structure:
    [
        { "category_name": "category1", "products": [{"id": 1, "name": "product1"}, ...] },
        { "category_name": "category2", "products": [{"id": 2, "name": "product2"}, ...] },
        ...
    ]
    '''

    # get all product_type_ids for this manufacturer
    junction_response = supabase.table('manufacturer_products') \
        .select('product_type_id') \
        .eq('manufacturer_id', manufacturer_id) \
        .execute()

    if not junction_response.data:
        raise HTTPException(status_code=404, detail="No products found for given manufacturer")

    product_type_ids = [item['product_type_id'] for item in junction_response.data]

    # get product details with category IDs
    products_response = supabase.table('product_types') \
        .select('product_type_id, product_type_name, product_category_id') \
        .in_('product_type_id', product_type_ids) \
        .execute()

    # get all unique category IDs
    category_ids = list(set([p['product_category_id'] for p in products_response.data]))

    # get category names
    categories_response = supabase.table('product_categories') \
        .select('product_category_id, category_name') \
        .in_('product_category_id', category_ids) \
        .execute()

    # create category map
    category_map = {cat['product_category_id']: cat['category_name'] for cat in categories_response.data}

    # group products by category
    products_by_category = {}
    for product in products_response.data:
        cat_id = product['product_category_id']
        if cat_id not in products_by_category:
            products_by_category[cat_id] = {
                'category_name': category_map.get(cat_id, 'Unknown'),
                'products': []
            }
        products_by_category[cat_id]['products'].append({
            'product_type_id': product['product_type_id'],
            'product_type_name': product['product_type_name']
        })

    return {
        "products": list(products_by_category.values())
    }


@router.get("/saved", status_code=200)
async def get_saved_manufacturers(
    supabase: Client = Depends(get_supabase_client),
    user = Depends(get_current_user)
):

    result = supabase.table("saved_manufacturers").select(
        "manufacturer_id, manufacturers(name, location, average_rating)"
    ).eq("user_id", user.id).execute()

    manufacturers = []
    for row in result.data:
        m = row.get("manufacturers", {})
        manufacturers.append({
            "manufacturer_id": row["manufacturer_id"],
            "name": m.get("name"),
            "location": m.get("location"),
            "average_rating": m.get("average_rating"),
        })

    return {"manufacturers": manufacturers}


@router.post("/{manufacturer_id}/save")
async def toggle_save_manufacturer(
    manufacturer_id: int, 
    supabase: Client = Depends(get_supabase_client),
    user = Depends(get_current_user)
):

    # check if already saved
    existing = supabase.table("saved_manufacturers").select("user_id").eq("user_id", user.id).eq("manufacturer_id", manufacturer_id).execute()

    if existing.data:
        # unsave
        supabase.table("saved_manufacturers").delete().eq("user_id", user.id).eq("manufacturer_id", manufacturer_id).execute()
        return {"saved": False}
    else:
        # save
        supabase.table("saved_manufacturers").insert({"user_id": user.id, "manufacturer_id": manufacturer_id}).execute()
        return {"saved": True}
    

@router.get("/{manufacturer_id}/save_status")
async def get_save_status(
    manufacturer_id: int, 
    supabase: Client = Depends(get_supabase_client),
    user = Depends(get_current_user)
):

    existing = supabase.table("saved_manufacturers").select("user_id").eq("user_id", user.id).eq("manufacturer_id", manufacturer_id).execute()
    return {"saved": bool(existing.data)}



@router.get("/{manufacturer_id}/saved_by")
async def get_saved_by(
    manufacturer_id: str,
    authorization: str = Header(...),
    supabase: Client = Depends(get_supabase_client)
):
    """
    Returns list of users who have saved this manufacturer.
    Only accessible by the linked manufacturer user.
    """
    try:
        token = authorization.replace("Bearer ", "")
        user_response = supabase.auth.get_user(token)
        user_id = user_response.user.id

        # verify this user actually owns this manufacturer
        link = supabase.table("user_manufacturers").select("manufacturer_id") \
            .eq("user_id", user_id).eq("manufacturer_id", manufacturer_id).execute()
        if not link.data:
            raise HTTPException(status_code=403, detail="Not authorized")

        # fetch all users who saved this manufacturer
        saved = supabase.table("saved_manufacturers").select("user_id") \
            .eq("manufacturer_id", manufacturer_id).execute()

        if not saved.data:
            return {"users": [], "count": 0}

        user_ids = [r["user_id"] for r in saved.data]

        users = supabase.table("users").select("user_id, name, profile_pic_url") \
            .in_("user_id", user_ids).execute()

        return {"users": users.data or [], "count": len(user_ids)}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {e}")


'''
Fetch detailed profile for a specific manufacturer
Retrieves manufacturer info, calculated rating average, and price range data

@param manufacturer_id: Unique identifier for the manufacturer
@return: Dictionary with manufacturer details, rating, and price range; error message if not found
'''
@router.get("/{manufacturer_id}")
async def get_manufacturer(
    manufacturer_id: str, 
    supabase: Client = Depends(get_supabase_client)
):

    try:
        #get the data from the manufacturer table for the specified manufacturer
        manufacturer_response = supabase.table('manufacturers').select(
            'manufacturer_id, name, location, address, phone, email, contactee, description, average_rating'
            ).eq('manufacturer_id', manufacturer_id).execute()
        
        if not manufacturer_response.data:
            raise HTTPException(status_code=404, detail="Couldn't find manufacturer from id in database")
        
        manufacturer = manufacturer_response.data[0]

        #get the reviews for that manfacturer
        reviews_response = supabase.table('reviews').select('rating').eq('manufacturer_id', manufacturer_id).execute()

        if reviews_response.data:
            ratings = [r['rating'] for r in reviews_response.data if r.get('rating')]
            manufacturer['rating'] = round(sum(ratings) / len(ratings), 1) if ratings else None
        else:
            manufacturer['rating'] = None

        #get the price range for that manufacturer
        manufacturer_price_response = supabase.table('manufacturer_prices').select('price_id').eq('manufacturer_id', manufacturer_id).execute()

        if manufacturer_price_response.data:

            price_range_ids = [item['price_id'] for item in manufacturer_price_response.data]

            price_range_response = supabase.table('prices').select('price_level').in_('price_id', price_range_ids).execute()

            if price_range_response.data:
                range_levels = [pr['price_level'] for pr in price_range_response.data]
                manufacturer['price_range'] = ", ".join(range_levels) if range_levels else None
            else:
                manufacturer['price_range'] = None
        else:
            manufacturer['price_range'] = None


        # look up the user_id linked to this manufacturer if there is one
        user_link = supabase.table("user_manufacturers").select('user_id').eq('manufacturer_id', manufacturer_id).execute()
        manufacturer['user_id'] = user_link.data[0]['user_id'] if user_link.data else None

        return manufacturer
    
    except HTTPException:
        #if one of the HTTPExceptions raised in try block is hit, just raise it here
        raise

    except Exception as e:
        # this except block is for unexpected exceptions
        raise HTTPException(status_code=500, detail=f"Internal server error: {e}")


@router.post("/create")
async def create_manufacturer(
    request: ManufacturerCreateRequest, 
    supabase: Client = Depends(get_supabase_client)
):
    """
    Create a new manufacturer account with all details from the multi-page form.
    
    Steps:
    1. Update user role to "manufacturer" in users table
    2. Create manufacturer record in manufacturers table
    3. Link services, product categories, price levels, and MOQ options
    """
    try:
        # Step 1: Update user role to manufacturer
        supabase.table("users").update({"role": "manufacturer"}).eq("user_id", request.user_id).execute()
        
        # Step 2: Create manufacturer record
        address = f"{request.street}, {request.state}, {request.zip}"
        
        manufacturer_data = {
            "name": request.manufacturer_name,
            "address": address,
            "location": request.city,
            "phone": request.phone,
            "email": request.manufacturer_email,
            "contactee": request.contactee,
            "description": request.description,
        }
        
        manufacturer_response = supabase.table("manufacturers").insert(manufacturer_data).execute()
        
        if not manufacturer_response.data:
            raise Exception("Failed to create manufacturer record")
        
        manufacturer_id = manufacturer_response.data[0]["manufacturer_id"]
        
        # Step 3: Link user to manufacturer
        supabase.table("user_manufacturers").insert({"user_id": request.user_id, "manufacturer_id": manufacturer_id}).execute()
        
        # Step 4: Link services
        if request.services:
            service_records = [{"manufacturer_id": manufacturer_id, "service_id": service_id} for service_id in request.services]
            supabase.table("manufacturer_services").insert(service_records).execute()
        
        # Step 5: Link product categories
        if request.product_categories:
            category_records = [{"manufacturer_id": manufacturer_id, "category_id": category_id} for category_id in request.product_categories]
            supabase.table("manufacturer_categories").insert(category_records).execute()
        
        # Step 6: Link price levels
        if request.price_levels:
            price_records = [{"manufacturer_id": manufacturer_id, "price_id": price_id} for price_id in request.price_levels]
            supabase.table("manufacturer_prices").insert(price_records).execute()
        
        # Step 7: Link MOQ options
        if request.minimums:
            minimum_records = [{"manufacturer_id": manufacturer_id, "minimum_id": minimum_id} for minimum_id in request.minimums]
            supabase.table("manufacturer_minimums").insert(minimum_records).execute()

        #print("It is done.")
        
        return {"message": "Manufacturer created successfully", "manufacturer_id": manufacturer_id}
    
    except Exception as e:
        print(f"Error in manufacturer creation: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create manufacturer: {str(e)}")


@router.post("/upload-logo")
async def upload_manufacturer_logo(
    manufacturer_id: int = Form(...),
    extension: str = Form(...),
    file: UploadFile = File(...),
    user_id: str = Form(...),
    supabase: Client = Depends(get_supabase_client)
):
    try:
        contents = await file.read()
        file_path = f"{manufacturer_id}.{extension}"

        # upload to manufacturer_logos bucket
        supabase.storage.from_("manufacturer-logos").upload(
            path=file_path,
            file=contents,
            file_options={"content-type": file.content_type, "upsert": "true"}
        )

        # update logo_extension on the manufacturer record
        supabase.table("manufacturers").update(
            {"logo_extension": extension}
        ).eq("manufacturer_id", manufacturer_id).execute()

        # also upload to profile_pics bucket named by user_id
        pfp_path = f"{user_id}.{extension}"
        supabase.storage.from_("profile_pics").upload(
            path=pfp_path,
            file=contents,
            file_options={"content-type": file.content_type, "upsert": "true"}
        )

        # build the public URL and update profile_pic_url in users table
        pfp_url = supabase.storage.from_("profile_pics").get_public_url(pfp_path)
        pfp_url = pfp_url.replace(".co//", ".co/").rstrip("?")

        if pfp_url:
            supabase.table("users").update(
                {"profile_pic_url": pfp_url}
            ).eq("user_id", user_id).execute()

        return {"message": "Logo uploaded successfully"}

    except Exception as e:
        print(f"Error uploading logo: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to upload logo: {str(e)}")