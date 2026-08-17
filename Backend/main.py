"""
main.py

Last Edited: 2/14/2026
Developers: Leo Plute, Jacob Nguyen, Luke Jones, Jacob Dietz
Description: FastAPI application entry point. Configures CORS middleware,
             and includes all API routers for auth, manufacturers, reviews
             consultant, designs, rfq's, and tech packs.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, manufacturers, reviews, consultant, designs, rfq, email_route, tech_pack

# Create FastAPI application instance
app = FastAPI()

# Add CORS middleware 
# *Allows frontend server to send requests to this, normally same origin policy on
#    browser would block this, this allows us to bypass that
# *Will eventually need to add real site URL here once we deploy the site
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://pinpointclothing.us"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Register all API route modules with their URL prefixes and documentation tags
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(manufacturers.router, prefix="/manufacturers", tags=["manufacturers"])
app.include_router(reviews.router, prefix="/reviews", tags=["reviews"])
app.include_router(consultant.router, prefix="/consultant", tags=["consultant"])
app.include_router(designs.router, prefix="/designs", tags=["designs"])
app.include_router(rfq.router, prefix="/rfq", tags=["rfq"])
app.include_router(email_route.router, prefix="/email", tags=["email"])
app.include_router(tech_pack.router, prefix="/techpack", tags=["techpack"])