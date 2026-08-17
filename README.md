# PinPoint

PinPoint is a B2B web platform connecting clothing designers and small brands with manufacturers. It provides manufacturer discovery and filtering, direct messaging, a 3D clothing design editor, AI consulting, and tech pack generation — all in one place.

## Project Structure

```
PinPoint/
├── Backend/       # FastAPI backend — see Backend/README.md
├── Frontend/      # React + Vite frontend — see Frontend/README.md
├── .gitlab-ci.yml # CICD Pipeline commands
└── README.md
```

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Three.js
- Backend: FastAPI (Python), Uvicorn
- Database & Auth: Supabase (PostgreSQL)
- File Storage: Supabase Storage
- Authentication: Supabase Auth, Google Auth
- Email: Postmark
- AI: Groq API
- Deployment: AWS EC2, Nginx

## Getting Started

See the README in each directory for full setup instructions:

- [Backend/README.md](Backend/README.md)
- [Frontend/README.md](Frontend/README.md)

## Team

- Leo Plute — Backend, Supabase, 3D editor
- Jacob Nguyen — Filtering, manufacturer matching, RFQ workflow
- Jacob Dietz — Frontend, data collection
- Luke Jones — Reviews, manufacturer profiles, helpful tips