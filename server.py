"from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import logging
import re
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
MODEL_PROVIDER = \"anthropic\"
MODEL_NAME = \"claude-sonnet-4-5-20250929\"

app = FastAPI(title=\"AI Stock Research Desk\")
api_router = APIRouter(prefix=\"/api\")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Models ----------
class AnalyzeRequest(BaseModel):
    query: str
    market: Optional[str] = \"auto\"  # auto | IN | US


class Holding(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticker: str
    name: str
    quantity: float
    avg_price: float
    added_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class HoldingCreate(BaseModel):
    ticker: str
    name: str
    quantity: float
    avg_price: float


class EvaluateRequest(BaseModel):
    query: str


# ---------- LLM helpers ----------
ANALYSIS_SYSTEM = \"\"\"You are an elite equity research analyst for a premium AI research terminal.
You produce sharp, decision-grade stock analyses synthesising public knowledge from Bloomberg,
Reuters, Economic Times and Moneycontrol style sources. You favour clarity over noise.

RULES:
- Always respond with valid JSON matching the exact schema requested. No prose outside JSON.
- Be concise, structured, actionable. Each bullet <= 22 words.
- Use numbers where helpful (ratios, growth %, debt). Mark estimates with \"~\".
- If the stock is ambiguous or unknown, set \"confidence\" low and say so in reasoning.
- Never invent specific recent news dates. Talk in qualitative terms when uncertain.
- AI score must reflect risk-adjusted quality: 0-40 weak, 41-60 average, 61-80 strong, 81-100 exceptional.\"\"\"

ANALYSIS_SCHEMA = \"\"\"{
  \"ticker\": \"best-guess ticker or exchange code e.g. RELIANCE.NS or AAPL\",
  \"name\": \"Company full name\",
  \"sector\": \"Sector\",
  \"market\": \"IN or US or OTHER\",
  \"one_liner\": \"One sharp sentence on what the company does and where it stands today\",
  \"bull_case\": [\"3-5 bullets of growth drivers / strengths\"],
  \"bear_case\": [\"3-5 bullets of risks / weaknesses\"],
  \"ratios\": {
    \"pe\": \"~value or N/A\",
    \"roe\": \"~value% or N/A\",
    \"roce\": \"~value% or N/A\",
    \"debt_to_equity\": \"~value or N/A\",
    \"revenue_growth_yoy\": \"~value% or N/A\",
    \"profit_margin\": \"~value% or N/A\",
    \"dividend_yield\": \"~value% or N/A\"
  },
  \"quarterly_summary\": \"2-3 sentence summary of the most recent quarterly results signal\",
  \"management_commentary\": [\"2-4 bullets of key earnings call / management guidance highlights\"],
  \"shareholding_changes\": [\"1-3 bullets on promoter / institutional shareholding trends\"],
  \"red_flags\": [\"0-4 bullets on governance, debt, accounting or declining metrics concerns\"],
  \"ai_score\": 0,
  \"score_reasoning\": \"2-3 sentence clear reasoning for the score\",
  \"verdict\": \"BUY | ACCUMULATE | HOLD | AVOID\",
  \"confidence\": \"low | medium | high\"
}\"\"\"


def _parse_json(raw: str) -> dict:
    if not raw:
        raise ValueError(\"empty response\")
    # strip code fences
    cleaned = re.sub(r\"^```(?:json)?\", \"\", raw.strip())
    cleaned = re.sub(r\"```$\", \"\", cleaned.strip())
    # locate first { and last }
    start = cleaned.find(\"{\")
    end = cleaned.rfind(\"}\")
    if start == -1 or end == -1:
        raise ValueError(\"no JSON object\")
    return json.loads(cleaned[start:end + 1])


async def _claude(session_id: str, system: str, user_text: str) -> str:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system,
    ).with_model(MODEL_PROVIDER, MODEL_NAME)
    return await chat.send_message(UserMessage(text=user_text))


# ---------- Routes ----------
@api_router.get(\"/\")
async def root():
    return {\"status\": \"ok\", \"service\": \"AI Stock Research Desk\", \"model\": MODEL_NAME}


@api_router.post(\"/analyze\")
async def analyze(req: AnalyzeRequest):
    if not req.query or len(req.query.strip()) < 1:
        raise HTTPException(400, \"query required\")
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, \"LLM key not configured\")

    market_hint = f\"Market hint: {req.market}.\" if req.market and req.market != \"auto\" else \"Infer market (India NSE/BSE vs US) from the query.\"

    prompt = f\"\"\"Analyse the stock: \"{req.query}\".
{market_hint}

Return ONLY valid JSON matching this exact schema (no extra keys, no prose outside JSON):
{ANALYSIS_SCHEMA}

Keep bullets crisp. Use ~ prefix for approximate numbers. Infer best-available ticker.\"\"\"

    session_id = f\"analysis-{uuid.uuid4()}\"
    try:
        raw = await _claude(session_id, ANALYSIS_SYSTEM, prompt)
        data = _parse_json(raw)
    except Exception as e:
        logger.exception(\"analysis failed\")
        raise HTTPException(502, f\"analysis failed: {e}\")

    record = {
        \"id\": str(uuid.uuid4()),
        \"query\": req.query,
        \"market\": req.market,
        \"created_at\": datetime.now(timezone.utc).isoformat(),
        \"data\": data,
    }
    await db.analyses.insert_one(dict(record))
    record.pop(\"_id\", None)
    return record


@api_router.get(\"/analyses/recent\")
async def recent_analyses(limit: int = 12):
    docs = await db.analyses.find({}, {\"_id\": 0}).sort(\"created_at\", -1).to_list(limit)
    # return slim list
    return [{
        \"id\": d[\"id\"],
        \"query\": d[\"query\"],
        \"ticker\": d.get(\"data\", {}).get(\"ticker\"),
        \"name\": d.get(\"data\", {}).get(\"name\"),
        \"ai_score\": d.get(\"data\", {}).get(\"ai_score\"),
        \"verdict\": d.get(\"data\", {}).get(\"verdict\"),
        \"created_at\": d[\"created_at\"],
    } for d in docs]


@api_router.get(\"/analysis/{analysis_id}\")
async def get_analysis(analysis_id: str):
    doc = await db.analyses.find_one({\"id\": analysis_id}, {\"_id\": 0})
    if not doc:
        raise HTTPException(404, \"not found\")
    return doc


# Portfolio
@api_router.get(\"/portfolio/holdings\", response_model=List[Holding])
async def list_holdings():
    docs = await db.holdings.find({}, {\"_id\": 0}).sort(\"added_at\", -1).to_list(1000)
    return docs


@api_router.post(\"/portfolio/holdings\", response_model=Holding)
async def add_holding(h: HoldingCreate):
    obj = Holding(**h.model_dump())
    await db.holdings.insert_one(obj.model_dump())
    return obj


@api_router.delete(\"/portfolio/holdings/{holding_id}\")
async def delete_holding(holding_id: str):
    res = await db.holdings.delete_one({\"id\": holding_id})
    if res.deleted_count == 0:
        raise HTTPException(404, \"not found\")
    return {\"ok\": True}


@api_router.post(\"/portfolio/evaluate\")
async def evaluate_vs_portfolio(req: EvaluateRequest):
    holdings = await db.holdings.find({}, {\"_id\": 0}).to_list(500)
    holdings_summary = [
        {\"ticker\": h[\"ticker\"], \"name\": h[\"name\"], \"qty\": h[\"quantity\"], \"avg\": h[\"avg_price\"]}
        for h in holdings
    ]

    system = \"\"\"You are a portfolio strategist. Given a user's current holdings and a stock of interest,
provide a sharp decision-grade assessment. Respond ONLY in valid JSON.\"\"\"

    schema = \"\"\"{
  \"is_held\": true | false,
  \"headline\": \"One sharp sentence verdict\",
  \"impact\": [\"3-5 bullets: concentration, sector tilt, correlation, diversification impact\"],
  \"recommendation\": \"ADD | AVOID | INCREASE | TRIM | HOLD\",
  \"position_sizing_pct\": \"e.g. 3-5% of portfolio, or 0 if avoid\",
  \"reasoning\": \"2-3 sentence clear rationale\"
}\"\"\"

    prompt = f\"\"\"Stock under consideration: \"{req.query}\"

Current holdings (may be empty):
{json.dumps(holdings_summary, indent=2)}

Return ONLY valid JSON with this schema:
{schema}\"\"\"

    try:
        raw = await _claude(f\"portfolio-{uuid.uuid4()}\", system, prompt)
        data = _parse_json(raw)
    except Exception as e:
        logger.exception(\"evaluate failed\")
        raise HTTPException(502, f\"evaluate failed: {e}\")

    return {\"query\": req.query, \"holdings_count\": len(holdings), \"evaluation\": data}


# mount
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=[\"*\"],
    allow_headers=[\"*\"],
)


@app.on_event(\"shutdown\")
async def shutdown_db_client():
    client.close()
"