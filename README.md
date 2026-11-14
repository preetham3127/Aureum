# Aureum — AI Stock Research Desk

An AI-powered equity research platform that transforms stock queries into structured investment research. Analyse companies, explore financial fundamentals, understand potential risks and evaluate stocks against your portfolio.

## Overview

Aureum is a full-stack AI stock research application designed to make equity research more accessible and structured.

Search for a company and receive an AI-generated research report containing its bull and bear cases, financial ratios, risk indicators, quarterly performance commentary and an AI-generated investment score.

The platform combines financial data retrieved through Yahoo Finance with AI-generated analysis powered by the Groq API.

## Features

### 1. AI-Powered Stock Analysis
- Search for companies by name or ticker.
- Generate structured equity research reports.
- Explore bull cases and bear cases.
- Review management commentary and quarterly performance summaries.
- Identify potential financial and business risks.

### 2. Financial Fundamentals
Displays key financial indicators, including:
- Price-to-Earnings (P/E) ratio
- Return on Equity (ROE)
- Return on Capital Employed (ROCE)
- Debt-to-Equity ratio
- Revenue growth
- Profit margin
- Dividend yield

Available financial data is retrieved through Yahoo Finance using `yfinance`. Missing values may be estimated by the AI and should be treated accordingly.

### 3. AI Score & Investment Verdict
- AI-generated score from 0–100.
- Score reasoning and confidence level.
- Investment verdict: BUY, ACCUMULATE, HOLD or AVOID.

### 4. Portfolio Management
- Add and manage stock holdings.
- Track quantity and average purchase price.
- Evaluate potential stocks against existing holdings.
- Receive AI-generated portfolio impact assessments.

### 5. Research History
- View recently generated stock analyses.
- Retrieve previous research reports.
- MongoDB persistence when a database connection is available.

### 6. Demo Mode
Aureum can run without a Groq API key using mock analysis responses, making it possible to explore the interface without configuring AI access.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML, CSS |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| UI & Animations | Framer Motion, Lucide React |
| Backend | Python, FastAPI |
| AI Integration | Groq API |
| Financial Data | Yahoo Finance (`yfinance`) |
| Database | MongoDB, Motor |
| API Communication | Axios, REST API |
| Deployment | Vercel, Render |

## Architecture

Aureum follows a frontend-backend architecture.

```text
                USER
                  |
                  v
          REACT FRONTEND
             (Vite)
                  |
                  v
             REST API
                  |
                  v
          FASTAPI BACKEND
             /       \
            /         \
           v           v
       GROQ API    YAHOO FINANCE
       (AI Analysis) (Financial Data)
            \         /
             \       /
              v     v
           RESEARCH REPORT
                  |
                  v
          PORTFOLIO / HISTORY
                  |
                  v
               MONGODB
          (Optional Persistence)
```

## Getting Started

Follow these instructions to run Aureum locally.

### Prerequisites

- Node.js 18 or later
- Python 3.10 or later
- pip
- Git
- A Groq API key for live AI analysis
- MongoDB (optional)

### 1. Clone the repository

```bash
git clone https://github.com/preetham3127/Aureum.git
cd Aureum
```

### 2. Configure the backend

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

**Windows PowerShell:**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your backend environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Configure the environment variables in `backend/.env`:

```env
GROQ_API_KEY=your_groq_api_key
MODEL_NAME=openai/gpt-oss-120b
MONGO_URL=mongodb://localhost:27017
DB_NAME=aureum
CORS_ORIGINS=http://localhost:5173
```

Get your API key from the [Groq Console](https://console.groq.com/).

MongoDB is optional. When unavailable, Aureum falls back to in-memory storage.

### 3. Start the backend

From the `backend` directory:

```bash
python -m uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

Backend API:

```text
http://localhost:8001
```

Interactive API documentation:

```text
http://localhost:8001/docs
```

### 4. Configure and start the frontend

Open another terminal and navigate to the project root.

Install dependencies:

```bash
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

For local development, leave `VITE_BACKEND_URL` empty to use the Vite development proxy.

Start the frontend:

```bash
npm run dev
```

Open Aureum:

```text
http://localhost:5173
```

Keep both the frontend and backend terminals running.

---

## API Endpoints

The FastAPI backend exposes the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/` | Backend health and configuration status |
| POST | `/api/analyze` | Generate stock analysis |
| GET | `/api/analyses/recent` | Retrieve recent analyses |
| GET | `/api/analysis/{analysis_id}` | Retrieve a specific analysis |
| GET | `/api/portfolio/holdings` | Retrieve portfolio holdings |
| POST | `/api/portfolio/holdings` | Add a portfolio holding |
| DELETE | `/api/portfolio/holdings/{holding_id}` | Delete a holding |
| POST | `/api/portfolio/evaluate` | Evaluate a stock against the portfolio |

Interactive API documentation is available at `/docs` when the backend is running.

---

## Production Build

To generate an optimized frontend production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

The generated frontend files are placed in the `dist/` directory.

## Deployment

Aureum includes deployment configuration for:

**Frontend — Vercel**
- Connect the GitHub repository.
- Framework: Vite.
- Build command: `npm run build`.
- Output directory: `dist`.
- Configure `VITE_BACKEND_URL` with the deployed backend URL.

**Backend — Render**
- Connect the GitHub repository.
- Root directory: `backend`.
- Runtime: Python.
- Build command: `pip install -r requirements.txt`.
- Start command:

```bash
python -m uvicorn server:app --host 0.0.0.0 --port $PORT
```

Configure the backend environment variables in Render, including `GROQ_API_KEY`, `MODEL_NAME`, `MONGO_URL`, `DB_NAME` and `CORS_ORIGINS`.

The repository includes a `render.yaml` configuration file.

---

## Project Structure

```text
Aureum/
│
├── backend/
│   ├── server.py
│   ├── requirements.txt
│   └── .env.example
│
├── public/
│   └── favicon.svg
│
├── src/
│   ├── components/
│   ├── pages/
│   └── ...
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── render.yaml
├── vercel.json
└── vite.config.js
```

## Disclaimer

Aureum is an educational and informational stock research tool. Its AI-generated scores, analysis and investment verdicts are not financial advice or guarantees of future performance.

Financial information may be delayed, incomplete or unavailable. Always independently verify financial data and conduct your own research before making investment decisions.

---

## Author

**Preetham Ghorpade**

GitHub: [@preetham3127](https://github.com/preetham3127)

Project: [Aureum — AI Stock Research Desk](https://github.com/preetham3127/Aureum)

---