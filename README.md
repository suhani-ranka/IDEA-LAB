# DINEZY – AI Powered Restaurant Dining Platform

**Your Table. Your Time. Your Taste.**

DINEZY is a full-stack single-restaurant dining platform connecting guests and restaurant owners through two dedicated interfaces:
1. **Customer Interface** — Landing experience, authentication, digital menu, smart table booking (with double-booking prevention), live queue tracking, QR smart menu, AI food recommendations, AI Smart Dining Assistant, and feedback submission.
2. **Restaurant Owner / Admin Console** — Independent owner login, real-time dashboard analytics, booking management, table floor management, queue dispatch, menu management (with photo upload), QR code generator/printer, and AI feedback analyzer.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Lucide React, Recharts, Socket.IO Client
- **Backend**: Node.js, Express.js, Socket.IO, Mongoose, JWT, bcryptjs, Multer, QRCode
- **Database**: MongoDB (`MONGO_URI` with automatic embedded `mongodb-memory-server` fallback if no local `mongod` is running)
- **AI Capabilities**: Gemini API support (`GEMINI_API_KEY` in `server/.env`) with deterministic, live-database-grounded fallbacks for all 4 AI features:
  1. AI Waiting-Time Prediction
  2. AI Food Recommendation
  3. AI Feedback Analyser
  4. AI Smart Dining Assistant

## Quick Start

```bash
# 1. Install all dependencies (root, server, client)
npm install
npm run install:all

# 2. Start both Backend (port 5000) & Frontend (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

## Demo Credentials
- **Customer Login**: `aarav@dinezy.in` / `customer123` (or `meera@dinezy.in` / `customer123`)
- **Owner / Admin Login** (`/owner/login`): `owner@dinezy.in` / `owner123`
- **QR Smart Menu Preview**: `/qr-menu/1` through `/qr-menu/10` (no login required)

## Environment Variables (`server/.env`)
- `PORT=5000`
- `CLIENT_URL=http://localhost:5173`
- `JWT_SECRET=...`
- `MONGO_URI=mongodb://127.0.0.1:27017/dinezy`
- `USE_MEMORY_DB_FALLBACK=true`
- `GEMINI_API_KEY=` *(optional — leave blank to use built-in rule-based AI engines)*
