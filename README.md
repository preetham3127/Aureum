<<<<<<< HEAD
<<<<<<< HEAD
# Aureum · AI Stock Research Desk

A premium AI-powered equity research terminal. Search any company to get a decision-grade analysis including bull/bear case, key ratios, red flags, management commentary, and a single AI score — synthesised by Groq LLM API from public financial research sources.

## ⚡ Quick Start

### Automated Start (Recommended)

**Windows:**
```bash
start.bat
```

**Linux/Mac:**
```bash
bash start.sh
```

This will start both services:
- Frontend: http://localhost:5173
- Backend: http://localhost:8001

### Manual Start

**Terminal 1 - Backend:**
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn server:app --reload --port 8001
```

**Terminal 2 - Frontend:**
```bash
npm install
npm run dev
# Opens at http://localhost:5173
```

### 3. Setup Backend API Key (Free)

Get a **FREE** Groq API Key:
1. Go to: https://console.groq.com
2. Sign up (free tier: 14,400 requests/day)
3. Create an API key
4. Add to `backend/.env`:
   ```
   GROQ_API_KEY=your_key_here
   ```

To run without an API key, set `GROQ_API_KEY=` (empty) for DEMO MODE with mock data.

## 🔧 Environment Setup

**Frontend** (root `.env`):
```env
# Leave empty to use Vite proxy → http://localhost:8001
VITE_BACKEND_URL=
```

**Backend** (`backend/.env`):
```env
GROQ_API_KEY=your_key_here               # Get free key at https://console.groq.com
MODEL_NAME=llama-3.3-70b-versatile        # Free Groq models
MONGO_URL=mongodb://localhost:27017       # Optional persistence
DB_NAME=aureum
CORS_ORIGINS=http://localhost:5173
```

##  🐛 Error Fixes Applied

The app now handles all error scenarios gracefully:

✅ **Comprehensive Error Handling**
- Specific error messages for auth, rate limits, timeouts, network issues
- Retry logic with exponential backoff
- 60-second timeout protection
- Validation on all inputs

✅ **Enhanced Logging**
- DEBUG level logging for troubleshooting
- Clear success/failure indicators
- Backend logs show exactly what went wrong

✅ **User-Friendly Messages**
- "API key issue. Contact support." (instead of generic 500)
- "Please wait a moment and try again." (for rate limits)
- "Make sure backend is running on port 8001" (for network errors)

✅ **Demo Mode Fallback**
- Leave GROQ_API_KEY empty to use demo data
- Perfect for UI testing without API key
- Clear indication that it's demo mode

See [FIXES_APPLIED.md](FIXES_APPLIED.md) for detailed technical changes.

## 🆘 Troubleshooting

**"Analysis failed. Try again." when clicking Analyse?**

1. Check backend terminal for the actual error
2. See [DEBUG_GUIDE.md](DEBUG_GUIDE.md) for solutions

**Backend won't start?**
```bash
# Make sure port 8001 is available
# Kill any process on that port and try again
python -m uvicorn server:app --reload --port 8001
```

**CORS error?**
- Make sure backend has correct CORS_ORIGINS in `.env`
- Default is `http://localhost:5173` (Vite dev server)

**Need to reset?**
```bash
# Kill all services and restart
pkill -f "uvicorn"      # or Task Manager on Windows
pkill -f "vite"
npm run dev
cd backend && python -m uvicorn server:app --reload --port 8001
```

## Project Structure

```
aureum/
├── src/
│   ├── main.jsx              # React entry
│   ├── App.jsx               # Router setup
│   ├── index.css             # Design tokens + global styles (Tailwind)
│   ├── lib/api.js            # Axios API client
│   ├── components/
│   │   ├── Layout.jsx        # Header + Nav + Footer
│   │   └── ScoreRing.jsx     # Animated SVG score ring
│   └── pages/
│       ├── Search.jsx        # Home / search + recent analyses
│       ├── Analysis.jsx      # Full stock research note
│       ├── Portfolio.jsx     # Holdings manager + AI evaluation
│       └── Settings.jsx      # Model / storage / disclaimer info
├── backend/
│   ├── server.py             # FastAPI application
│   ├── requirements.txt
│   └── .env.example
├── public/favicon.svg
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

## Features

- **AI Analysis** — Bull/bear case, financial ratios, red flags, quarterly signal, management commentary, shareholding trends
- **AI Score** — 0–100 risk-adjusted quality score with reasoning
- **Verdict** — BUY / ACCUMULATE / HOLD / AVOID
- **Portfolio** — Track holdings and get AI evaluation of any stock against your book
- **Recent** — Auto-saved analyses persist via MongoDB
=======
# aureum
Aureum Research Desk — AI-powered equity research platform that generates decision-grade stock analysis, bull/bear cases, key ratios, red flags, sentiment signals, and portfolio insights in seconds.
>>>>>>> d34f3bc25fb814e1ae302e330e0ecbdc8dc87a55
=======
# Aureum
Real-time stock intelligence platform that lets users search any stock by name and instantly get the latest news, company insights, market updates, and relevant financial information in one place. Designed for faster research, smarter investing decisions, and a clean user experience.
>>>>>>> 9f371981bc7e434f6d6ebfe7d937a5d8baa8d1f8
