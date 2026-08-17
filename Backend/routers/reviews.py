"""
reviews.py

Last Edited: 2/6/2026
Developers: Luke Jones, Leo Plute
Description: Manufacturer reviews endpoints. Allows users to submit ratings
             and written reviews for manufacturers
"""

from fastapi import APIRouter, Header, HTTPException, Depends
from supabase import Client
from config.database import get_supabase_client

router = APIRouter()

'''
Submit a new review and rating for a manufacturer
Creates review record in database with rating (1-5 stars) and written feedback

@param review: Dictionary containing manufacturer_id, user_id, rating (int 1-5), and review text
@return: 204 status code
'''
@router.post("", status_code=204)
async def create_review(review : dict, 
                        authorization: str = Header(...),
                        supabase: Client = Depends(get_supabase_client)
):
    try:

        #1 extract jwt
        try:
            token = authorization.replace("Bearer ", "")
        except:
            raise HTTPException(status_code=401, detail="Missing authorization header")
        
        #2 verify jwt
        try:
            user_response = supabase.auth.get_user(token)
            user_id = user_response.user.id 
        except:
            raise HTTPException(status_code=401, detail="Invalid token")

        insertResponse = supabase.table("reviews").insert({
            "manufacturer_id": review['manufacturer_id'],
            "user_id": user_id,
            "rating": review['rating'],
            "review":  review['review'],
            #supabase automatically will make the created_at col bc of the default value set to 'now()' during table creation
        }).execute()

        # Now update the average rating for this manufacturer
        # Get all ratings for manufacturer.
        ratingsResponse = (
            supabase
            .table("reviews")
            .select("rating")
            .eq("manufacturer_id", review['manufacturer_id'])
            .execute()
        )

        # Calculate average rating.
        ratings = [r["rating"] for r in ratingsResponse.data]
        avgRating = sum(ratings) / len(ratings)

        # Save average rating in the database.
        avgRatingResponse = (
            supabase
            .table("manufacturers")
            .update({"average_rating": avgRating})
            .eq("manufacturer_id", review['manufacturer_id'])
            .execute()
        )

        return 
    
    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error, unexpected exception hit: {e}")
    

@router.get('/user')
async def get_users_reviews(
    authorization: str = Header(...),
    supabase: Client = Depends(get_supabase_client)
):
    try:

        #1 extract jwt
        try:
            token = authorization.replace("Bearer ", "")
        except:
            raise HTTPException(status_code=401, detail="Missing authorization header")
        
        #2 verify jwt
        try:
            user_response = supabase.auth.get_user(token)
            user_id = user_response.user.id #extract user_id from VERIFIED token
        except:
            raise HTTPException(status_code=401, detail="Invalid token")

        # get all reviews by this user
        response = supabase.table('reviews').select('*').eq('user_id', user_id).execute()
        
        if not response.data:
            return { "reviews": [] }
        
        # parse reviews and fetch manufacturer names
        parsed_reviews = []
        for review in response.data:
            # get manufacturer name
            manufacturer_response = supabase.table('manufacturers').select('name').eq('manufacturer_id', review['manufacturer_id']).single().execute()
            
            manufacturer_name = manufacturer_response.data['name'] if manufacturer_response.data else 'Unknown Manufacturer'
            
            parsed_reviews.append({
                'id': review['review_id'],
                'manufacturer_name': manufacturer_name,
                'rating': review['rating'],
                'message': review['review'],
                'created_at': review['created_at']
            })
        
        return {"reviews": parsed_reviews}
    
    except HTTPException:
        raise
        
    except Exception as e:
        print(f"Error fetching user reviews: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error, unexpected exception hit: {e}")
    

@router.get('/manufacturer/{manufacturer_id}')
async def get_manufacturers_reviews(
    manufacturer_id: str,
    supabase: Client = Depends(get_supabase_client)
):
    try:
        # get all reviews for this manufacturer
        response = supabase.table('reviews').select('*').eq('manufacturer_id', manufacturer_id).execute()
        
        if not response.data:
            return {"reviews": []}
        
        # parse reviews and fetch user names
        parsed_reviews = []
        for review in response.data:
            # get user name
            try:
                user_response = supabase.table('users').select('name').eq('user_id', review['user_id']).single().execute()
                user_name = user_response.data.get('name', '').strip() if user_response.data else ''
                if not user_name or user_name == '':
                    user_name = "Unnamed user"
            except:
                #TODO: Change
                user_name = "Jane Doe"
            
            parsed_reviews.append({
                'id': review['review_id'],
                'user_name': user_name,
                'rating': review['rating'],
                'message': review['review'],
                'created_at': review['created_at']
            })
        
        return {"reviews": parsed_reviews}
    
    except HTTPException:
        raise
        
    except Exception as e:
        print(f"Error fetching manufacturer reviews: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error, unexpected exception hit: {e}")
