# Peblo AI Notes Workspace

A simple MERN stack app for the Peblo Full Stack Developer challenge: collaborative AI-powered notes with auth, tags, search, public sharing, and a productivity dashboard.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React (Vite), Tailwind CSS, React Router, Axios, Recharts |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB |
| Auth | JWT + bcrypt |
| AI | Google Gemini API (optional — mock summaries if no key) |
| Editor | React Quill — rich text (bold, lists, links, headers) |
| Preview | HTML + legacy Markdown support on shared notes |

## MERN architecture

```mermaid
flowchart LR
  subgraph Client
    React[React + Vite]
  end
  subgraph Server
    Express[Express API]
    Gemini[Gemini AI]
  end
  subgraph Data
    MongoDB[(MongoDB Atlas)]
  end
  React -->|REST + JWT| Express
  Express --> MongoDB
  Express --> Gemini
```

## Project structure

```
Peblo-AiNotes/
├── client/          React frontend
├── server/          Express API
├── samples/         Example API responses
└── README.md
```

## Prerequisites

1. **Node.js** 18+ ([nodejs.org](https://nodejs.org))
2. **MongoDB** — local install OR free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
3. **Gemini API key** (optional) — [Google AI Studio](https://aistudio.google.com/apikey). Without it, the app still works using a local mock summary.

## Setup

### 1. Clone and install

```bash
cd Peblo-AiNotes
npm install
npm run install:all

copy server\.env.example server\.env
copy client\.env.example client\.env
```

Or install each folder separately (`cd server && npm install`, etc.).

### 2. Configure environment

Edit `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/peblo-notes
JWT_SECRET=your_super_secret_key_here
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3-flash-preview
```

Edit `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run MongoDB

- **Local:** start MongoDB service, or run `mongod`
- **Atlas:** paste your connection string into `MONGO_URI`

### 4. Start the app

**Option A — one command (root):**

```bash
npm run dev
```

**Option B — two terminals:**

```bash
cd server && npm run dev
cd client && npm run dev
```

Open **http://localhost:5173**

## Auth flow

1. **Register** at `/signup` — account is created (you are **not** logged in yet)
2. You are redirected to **Login** with your email prefilled
3. Enter your password — only valid credentials grant access to `/notes`

## How to test

1. Register, then log in with the same email and password
2. Create a note — use the **Quill** rich text editor (Edit / Preview tabs)
3. Type content — it auto-saves after ~1 second
3. Click **Generate AI Summary** for summary + action items
4. Use search and tag filter on the Notes page
5. Click **Share publicly** — copy the public link and open in incognito
6. Open **Dashboard** for stats and weekly chart

### Automated tests

```bash
# Backend (needs MongoDB in server/.env)
cd server
npm install
npm test

# Frontend
cd client
npm install
npm test

# Full API smoke test (server must be running)
cd server
npm run test:api
```

## API overview

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/auth/signup` | No |
| POST | `/api/auth/login` | No |
| GET | `/api/notes` | Yes |
| POST | `/api/notes` | Yes |
| PATCH | `/api/notes/:id` | Yes |
| POST | `/api/notes/:id/generate-summary` | Yes |
| GET | `/api/shared/:shareId` | No |
| GET | `/api/dashboard/stats` | Yes |

See `samples/api-responses.json` for example payloads.

## Architecture (simple)

- **Frontend** stores JWT in `localStorage` and sends `Authorization: Bearer <token>` on each request.
- **Backend** validates JWT in `middleware/auth.js` before note routes.
- **AI** runs only on the server (`server/services/aiService.js`) so API keys never reach the browser.
- **Public notes** get a `shareId` (UUID); `/shared/:shareId` returns data only when `isPublic` is true.

## Submission checklist

- [ ] GitHub repo (no `.env` with real secrets)
- [ ] README (this file)
- [ ] Demo video (5–10 min walkthrough)
- [ ] Sample outputs in `samples/`

## Demo video outline

1. Signup / login
2. Create note + auto-save
3. AI summary
4. Search and tag filter
5. Public share link
6. Dashboard insights
