# Backend

## File Structure

```
Backend/
├── main.py                      # Application entry point, router registration
├── email_service.py             # Postmark email sending and templating
├── security.py                  # JWT bearer token authentication dependency
├── config/
│   └── database.py              # Supabase and Groq client configuration
├── prompts/
│   └── consultant.py            # Prompt instructions for Groq
├── routers/
│   ├── auth.py                  # User authentication endpoints
│   ├── consultant.py            # AI consultant chat endpoint
│   ├── designs.py               # 3D design management endpoints
│   ├── email_route.py           # Emailing sending/receiving endpoint
│   ├── manufacturers.py         # Manufacturer data endpoints
│   ├── reviews.py               # Review submission endpoints
│   ├── rfq.py                   # Request for Quote endpoints
│   └── tech_pack.py             # Tech Pack generation endpoint
├── scripts/
│   ├── all_manufacturers.json   # JSON for scraped manufacturers
│   ├── dataToDB.py              # Scraped JSON -> DB script
│   ├── dataToTestDB.py          # Scraped JSON -> Test DB script
│   ├── dbTests.py               # Simple tests for JSON -> DB
│   ├── newScraper.py            # Optimized version of original scraper
│   ├── process_log.txt          # Log of JSON -> DB process
│   ├── scraper.py               # Original scraper
│   ├── seed_test_log.txt        # Log of JSON -> Test DB process
│   └── test_manufacturers.json  # 10 test manufacturers for test DB
├── templates/emails/
│   ├── base.html                # Outer email layout wrapper
│   └── footer.html              # PinPoint logo and attribution
├── tests/
│   ├── conftest.py              # Shared fixtures and test client setup
│   ├── test_auth.py             # Tests for profile picture upload endpoint
│   ├── test_consultant.py       # Tests for AI Consultant
│   ├── test_designs.py          # Tests for 3d design save/delete
│   ├── test_manufacturers.py    # Tests for manufacturer listing/filtering endpoints
│   ├── test_reviews.py          # Tests for reviews CRUD endpoints
│   └── test_rfq.py              # Tests for RFQ submission endpoints
├── venv/                        # Virtual environment
├── requirements.txt
└── .env                         # Environment variables (not in repo)
```

## First-Time Setup

1. **Create and activate virtual environment:**

   **Mac/Linux:**
   cd Backend
   python3 -m venv venv
   source venv/bin/activate

   **Windows:**
   cd Backend
   python -m venv venv
   venv\Scripts\activate

2. **Install dependencies:**
   pip install -r requirements.txt

3. **Configure environment variables:**
   
   Create a `.env` file in the `Backend/` directory with:

   SUPABASE_URL
   SUPABASE_KEY
   GROQ_API_KEY
   GROQ_MODEL
   POSTMARK_API_TOKEN
   FROM_EMAIL
   NGROK_AUTHTOKEN
   POSTMARK_INBOUND_DOMAIN
   TEST_SUPABASE_URL
   TEST_SUPABASE_KEY
   TEST_USER_EMAIL
   TEST_USER_PASSWORD


## Activating Virtual Environment

**Mac/Linux:**
```
source venv/bin/activate
```

**Windows:**
```
venv\Scripts\activate
```

## Running the Server

**Make sure virtual environment is activated**, then:

 - uvicorn main:app --reload --host 127.0.0.1 --port 8000

## Stopping the Server

- Press `Ctrl+C` in the terminal
- To exit virtual environment: `deactivate`

## API Endpoints

- Auth: `POST /auth/updatePFP`
- Manufacturers: `GET /manufacturers`, `GET /manufacturers/{manufacturer_id}`
- Reviews: `POST /reviews`, `GET /reviews/user`, `GET /reviews/manufacturer/{manufacturer_id}`
- Consultant: `POST /consultant/chat`
- Designs: `POST /designs/save`, `GET /designs/saved_designs`, `DELETE /designs/delete/{design_id}`
- RFQ: `POST /rfq/submit`, `GET /rfq/conversations`, `GET /rfq/conversations/{conversation_id}/messages`
- Tech Pack: `POST /techpack/generate`
