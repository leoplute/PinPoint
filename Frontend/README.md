# Frontend

React + Vite frontend for the PinPoint platform.

## File Structure

```
Frontend/
├── public/
│   ├── textures/              # 3D model texture files
│   ├── elements/              # 3D model element files
│   └── ...                    # misc images used across the site
├── src/
│   ├── api/
│   │   ├── api.js             # FastAPI backend request helpers
│   │   ├── email.js           # Email-related API calls
│   │   └── supabaseClient.js  # Supabase client initialization
│   ├── assets/                # SVG icons and static assets
│   ├── components/            # Reusable UI components
│   ├── constants/
│   │   └── designTips.js      # 3D editor tip content
│   ├── contexts/
│   │   ├── authContext.js     # Global authentication state
│   │   └── ChatContext.js     # AI consultant chat state
│   ├── mutations/
│   │   └── email.js           # Email mutation hooks
│   └── pages/                 # Top-level page components
├── tests/e2e/
│   └── manufacturer.spec.js   # Simple Playwright end-to-end tests
├── .env.development           # Development environment variables
├── .env.local                 # Local environment overrides
├── .env.production            # Production environment variables
├── index.html                 # App entry HTML
├── package.json               # Dependencies and scripts
└── playwright.config.js       # Playwright test configuration
```


## First-Time Setup

1. Install Dependencies

 - cd Frontend
 - npm install

2. Install Playwright Browsers

 - npx playwright install

3. Configure environment variables

 - create a '.env.local. file in 'Frontend/' director with:
    VITE_SUPABASE_URL=your_supabase_url
    VITE_SUPABASE_KEY=your_supabase_anon_key
    VITE_API_URL=your_fastapi_backend_url


## Running the App

 - npm run dev

The app will be available at `http://localhost:5173`

## Stopping the App

 - Press `Ctrl-C` in the terminal

## Running Tests

 - Make sure the dev server is running, then:
 - npx playwright test