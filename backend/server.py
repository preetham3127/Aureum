from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import json
import logging
import re
import uuid
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, validator
from typing import List, Optional
from datetime import datetime, timezone

from groq import AsyncGroq, APIError, RateLimitError, AuthenticationError
import yfinance as yf

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

GROQ_API_KEY = os.environ.get('GROQ_API_KEY', '').strip()
MODEL_NAME = os.environ.get('MODEL_NAME', 'llama-3.3-70b-versatile')

app = FastAPI(title="Aureum AI Stock Research Desk")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

DEMO_MODE = not bool(GROQ_API_KEY)
if DEMO_MODE:
    logger.warning("⚠️  GROQ_API_KEY not set — running in DEMO mode with mock responses.")
    logger.warning("To enable real AI analysis, set GROQ_API_KEY in backend/.env")
else:
    logger.info(f"✓ Using Groq API with model: {MODEL_NAME}")

# ---------------------------------------------------------------------------
# MongoDB — optional, lazy, non-blocking
# ---------------------------------------------------------------------------
_db = None
_mongo_client = None
_mongo_available = False

async def _get_db():
    """Return MongoDB db handle if available, else None."""
    global _db, _mongo_client, _mongo_available
    if _db is not None:
        return _db if _mongo_available else None
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    db_name = os.environ.get('DB_NAME', 'aureum')
    try:
        from motor.motor_asyncio import AsyncIOMotorClient
        _mongo_client = AsyncIOMotorClient(
            mongo_url,
            serverSelectionTimeoutMS=2000,
            connectTimeoutMS=2000,
            socketTimeoutMS=3000,
        )
        # Ping to verify connection
        await _mongo_client.admin.command('ping')
        _db = _mongo_client[db_name]
        _mongo_available = True
        logger.info("MongoDB connected successfully.")
    except Exception as e:
        logger.warning(f"MongoDB unavailable — using in-memory cache only: {e}")
        _mongo_available = False
        _db = None
    return _db if _mongo_available else None


# ---------------------------------------------------------------------------
# In-memory primary store (ordered dict for recency sorting)
# ---------------------------------------------------------------------------
from collections import OrderedDict

_analysis_cache: OrderedDict = OrderedDict()   # id -> record
_holdings_cache: OrderedDict = OrderedDict()   # id -> holding

MAX_CACHE = 100


def _cache_analysis(record: dict):
    _analysis_cache[record["id"]] = record
    if len(_analysis_cache) > MAX_CACHE:
        _analysis_cache.popitem(last=False)


def _cache_holding(obj: dict):
    _holdings_cache[obj["id"]] = obj


# ---------- Models ----------
class AnalyzeRequest(BaseModel):
    query: str
    market: Optional[str] = "auto"
    
    @validator('query')
    def query_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError('query cannot be empty')
        if len(v.strip()) < 2:
            raise ValueError('query must be at least 2 characters')
        if len(v.strip()) > 200:
            raise ValueError('query must be less than 200 characters')
        return v.strip()
    
    @validator('market')
    def market_valid(cls, v):
        if v not in ['auto', 'IN', 'US', 'OTHER']:
            raise ValueError(f'market must be one of: auto, IN, US, OTHER')
        return v


class Holding(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticker: str
    name: str
    quantity: float
    avg_price: float
    added_at: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )


class HoldingCreate(BaseModel):
    ticker: str
    name: str
    quantity: float
    avg_price: float


class EvaluateRequest(BaseModel):
    query: str


# ---------- Demo mock responses ----------
def _demo_analysis(query: str) -> dict:
    return {
        "ticker": query.upper()[:6].replace(" ", ""),
        "name": f"{query} (Demo Mode)",
        "sector": "Technology",
        "market": "IN",
        "one_liner": f"Demo mode is active — add a GROQ_API_KEY to backend/.env for real AI analysis of {query}.",
        "bull_case": [
            "Strong revenue growth trajectory over past 3 years",
            "Market leader with significant competitive moat in core segments",
            "Healthy balance sheet with low debt-to-equity of ~0.3",
            "Expanding into high-margin adjacencies with clear TAM",
        ],
        "bear_case": [
            "Premium valuation leaves limited margin of safety at current levels",
            "Competitive pressures intensifying from global and domestic players",
            "Regulatory uncertainty in core markets could compress multiples",
            "Management bandwidth stretched across multiple simultaneous initiatives",
        ],
        "ratios": {
            "pe": "~25x",
            "roe": "~18%",
            "roce": "~22%",
            "debt_to_equity": "~0.3",
            "revenue_growth_yoy": "~15%",
            "profit_margin": "~12%",
            "dividend_yield": "~1.2%",
        },
        "quarterly_summary": "Demo mode active. In live mode, this section shows a 2–3 sentence AI summary of the latest quarterly results signal.",
        "management_commentary": [
            "Demo: Management guidance and capex outlook would appear here",
            "Demo: Expansion plans, segment-wise growth targets",
            "Demo: Commentary on macro headwinds and mitigation strategy",
        ],
        "shareholding_changes": [
            "Demo: Promoter holding trends and pledge status",
            "Demo: FII/DII net buying or selling pattern over last 2 quarters",
        ],
        "red_flags": [],
        "ai_score": 72,
        "score_reasoning": "Demo score shown for UI preview. Add your GROQ_API_KEY to backend/.env to get a real risk-adjusted AI score.",
        "verdict": "HOLD",
        "confidence": "low",
    }


def _demo_evaluation(query: str) -> dict:
    return {
        "is_held": False,
        "headline": f"Demo mode — add GROQ_API_KEY for real portfolio evaluation of {query}.",
        "impact": [
            "Demo: Sector concentration analysis would appear here",
            "Demo: Correlation with existing holdings",
            "Demo: Diversification impact assessment",
            "Demo: Position sizing recommendation",
        ],
        "recommendation": "HOLD",
        "position_sizing_pct": "3–5% of portfolio",
        "reasoning": "This is a demo response. Configure your GROQ_API_KEY in backend/.env to get real AI-powered portfolio fit analysis.",
    }


# ---------------------------------------------------------------------------
# Live financial data via Yahoo Finance (yfinance)
# ---------------------------------------------------------------------------

def _fmt(val, pct=False, decimals=1):
    """Format a numeric value for display. Returns None if val is missing."""
    if val is None:
        return None
    try:
        v = float(val)
        if pct:
            return f"{v * 100:.{decimals}f}%"
        return f"{v:.{decimals}f}"
    except (TypeError, ValueError):
        return None


def _fetch_live_ratios(ticker_symbol: str) -> dict:
    """
    Fetch live fundamental ratios from Yahoo Finance.
    Returns a dict of ratio strings (or None for missing fields).
    Falls back gracefully — never raises.
    """
    result = {
        "pe": None,
        "roe": None,
        "roce": None,
        "debt_to_equity": None,
        "revenue_growth_yoy": None,
        "profit_margin": None,
        "dividend_yield": None,
        "ticker_resolved": ticker_symbol,
        "data_source": "Yahoo Finance (live)",
    }
    if not ticker_symbol:
        return result
    try:
        t = yf.Ticker(ticker_symbol)
        info = t.info or {}

        # --- P/E (trailing preferred, forward as fallback) ---
        pe_raw = info.get("trailingPE") or info.get("forwardPE")
        if pe_raw:
            result["pe"] = f"{float(pe_raw):.1f}x"

        # --- ROE ---
        roe_raw = info.get("returnOnEquity")
        if roe_raw is not None:
            result["roe"] = f"{float(roe_raw) * 100:.1f}%"

        # --- Profit Margin ---
        pm_raw = info.get("profitMargins")
        if pm_raw is not None:
            result["profit_margin"] = f"{float(pm_raw) * 100:.1f}%"

        # --- Revenue Growth YoY ---
        rev_raw = info.get("revenueGrowth")
        if rev_raw is not None:
            result["revenue_growth_yoy"] = f"{float(rev_raw) * 100:.1f}%"

        # --- Dividend Yield ---
        # trailingAnnualDividendYield is a true decimal (0.0044 = 0.44%)
        # dividendYield from Yahoo is already a percentage figure (0.41 = 0.41%)
        tady = info.get("trailingAnnualDividendYield")
        dy_raw = info.get("dividendYield")
        if tady is not None and float(tady) > 0:
            result["dividend_yield"] = f"{float(tady) * 100:.2f}%"
        elif dy_raw is not None and float(dy_raw) > 0:
            # Already a percentage — display as-is
            result["dividend_yield"] = f"{float(dy_raw):.2f}%"

        # --- D/E ratio ---
        de_raw = info.get("debtToEquity")
        if de_raw is not None:
            # Yahoo returns D/E * 100 for some tickers; normalise if > 20
            de_val = float(de_raw)
            if de_val > 20:
                de_val = de_val / 100
            result["debt_to_equity"] = f"{de_val:.2f}x"

        # --- ROCE: calculate from financials if possible ---
        try:
            bs = t.balance_sheet
            inc = t.income_stmt
            if bs is not None and inc is not None and not bs.empty and not inc.empty:
                # EBIT = Operating Income (most recent column)
                ebit = None
                for label in ["Operating Income", "EBIT", "Ebit"]:
                    if label in inc.index:
                        ebit = inc.loc[label].iloc[0]
                        break

                # Total Capital = Total Equity + Total Debt
                total_equity = None
                for label in ["Stockholders Equity", "Total Stockholder Equity",
                               "Total Equity Gross Minority Interest", "Common Stock Equity"]:
                    if label in bs.index:
                        total_equity = bs.loc[label].iloc[0]
                        break

                total_debt = None
                for label in ["Total Debt", "Long Term Debt", "Net Debt"]:
                    if label in bs.index:
                        total_debt = bs.loc[label].iloc[0]
                        break

                if ebit is not None and total_equity is not None:
                    capital_employed = float(total_equity) + (float(total_debt) if total_debt is not None else 0)
                    if capital_employed > 0:
                        roce_val = float(ebit) / capital_employed * 100
                        result["roce"] = f"{roce_val:.1f}%"
        except Exception as e:
            logger.debug(f"ROCE calculation failed for {ticker_symbol}: {e}")

        logger.info(f"✓ Live ratios fetched for {ticker_symbol}: PE={result['pe']}, ROE={result['roe']}, ROCE={result['roce']}")
    except Exception as e:
        logger.warning(f"yfinance fetch failed for {ticker_symbol}: {e}")
    return result


async def _resolve_ticker(query: str, market: str) -> str:
    """
    Use the LLM to resolve a company name/query to a Yahoo Finance ticker symbol.
    e.g. "Reliance Industries" -> "RELIANCE.NS"
    Falls back to empty string on failure.
    """
    market_hint = ""
    if market == "IN":
        market_hint = "The company is Indian (NSE/BSE). Use .NS suffix for NSE tickers (e.g. RELIANCE.NS, HDFCBANK.NS)."
    elif market == "US":
        market_hint = "The company is US-listed. Use standard NYSE/NASDAQ tickers (e.g. AAPL, MSFT, NVDA)."
    else:
        market_hint = "Infer the market. Use .NS for Indian stocks on NSE, standard tickers for US stocks."

    prompt = f"""Given this stock query: "{query}"
{market_hint}
Respond with ONLY the Yahoo Finance ticker symbol (e.g. RELIANCE.NS or AAPL). Nothing else, no explanation."""
    try:
        raw = await _call_ai(
            "You are a financial data specialist. Your only job is to output a single Yahoo Finance ticker symbol.",
            prompt,
            retries=1,
        )
        ticker = raw.strip().split()[0].upper().strip('"\'.,')
        logger.info(f"Resolved ticker for '{query}': {ticker}")
        return ticker
    except Exception as e:
        logger.warning(f"Ticker resolution failed for '{query}': {e}")
        return ""


# ---------- LLM prompts ----------
ANALYSIS_SYSTEM = """You are an elite equity research analyst for a premium AI research terminal.
You produce sharp, decision-grade stock analyses synthesising public knowledge from Bloomberg,
Reuters, Economic Times and Moneycontrol style sources. You favour clarity over noise.

RULES:
- Always respond with valid JSON matching the exact schema requested. No prose outside JSON.
- Be concise, structured, actionable. Each bullet <= 22 words.
- Use the LIVE FINANCIAL DATA provided in the prompt — do NOT invent or override those numbers.
- If live data is marked N/A, you may estimate with "~" prefix.
- If the stock is ambiguous or unknown, set "confidence" low and say so in reasoning.
- Never invent specific recent news dates. Talk in qualitative terms when uncertain.
- ai_score must be an integer 0-100 reflecting risk-adjusted quality: 0-40 weak, 41-60 average, 61-80 strong, 81-100 exceptional."""

ANALYSIS_SCHEMA = """{
  "ticker": "best-guess ticker e.g. RELIANCE.NS or AAPL",
  "name": "Company full name",
  "sector": "Sector",
  "market": "IN or US or OTHER",
  "one_liner": "One sharp sentence on what the company does and where it stands today",
  "bull_case": ["3-5 bullets of growth drivers / strengths"],
  "bear_case": ["3-5 bullets of risks / weaknesses"],
  "ratios": {
    "pe": "~value or N/A",
    "roe": "~value% or N/A",
    "roce": "~value% or N/A",
    "debt_to_equity": "~value or N/A",
    "revenue_growth_yoy": "~value% or N/A",
    "profit_margin": "~value% or N/A",
    "dividend_yield": "~value% or N/A"
  },
  "quarterly_summary": "2-3 sentence summary of the most recent quarterly results signal",
  "management_commentary": ["2-4 bullets of key earnings call / management guidance highlights"],
  "shareholding_changes": ["1-3 bullets on promoter / institutional shareholding trends"],
  "red_flags": ["0-4 bullets on governance, debt, accounting or declining metrics concerns"],
  "ai_score": 0,
  "score_reasoning": "2-3 sentence clear reasoning for the score",
  "verdict": "BUY | ACCUMULATE | HOLD | AVOID",
  "confidence": "low | medium | high"
}"""


def _parse_json(raw: str) -> dict:
    """Parse JSON from AI response with comprehensive error handling."""
    try:
        if not raw or not raw.strip():
            raise ValueError("Empty AI response received")
        
        # Log the raw response for debugging (first 500 chars)
        logger.debug(f"Raw AI response (first 500 chars): {raw[:500]}")
        
        # Clean markdown code blocks
        cleaned = re.sub(r"^```(?:json)?", "", raw.strip(), flags=re.MULTILINE)
        cleaned = re.sub(r"```$", "", cleaned.strip(), flags=re.MULTILINE)
        
        # Find JSON object
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start == -1 or end == -1:
            logger.error(f"No JSON object found in response: {cleaned[:200]}")
            raise ValueError("No JSON object found in AI response")
        
        json_str = cleaned[start: end + 1]
        parsed = json.loads(json_str)
        
        logger.debug(f"Successfully parsed AI response: {list(parsed.keys())}")
        return parsed
    except json.JSONDecodeError as e:
        logger.error(f"JSON decode error: {e}, raw response: {raw[:300]}")
        raise ValueError(f"Invalid JSON from AI: {e}")
    except Exception as e:
        logger.error(f"JSON parse error: {e}")
        raise


async def _call_ai(system: str, user_text: str, retries: int = 2) -> str:
    """Call Groq API with comprehensive error handling and retry mechanism."""
    last_error = None
    
    for attempt in range(retries):
        try:
            logger.info(f"Calling Groq API (attempt {attempt + 1}/{retries})...")
            logger.debug(f"Model: {MODEL_NAME}, User query length: {len(user_text)}")
            
            aclient = AsyncGroq(api_key=GROQ_API_KEY)
            
            # Add timeout to prevent hanging forever
            response = await asyncio.wait_for(
                aclient.chat.completions.create(
                    model=MODEL_NAME,
                    messages=[
                        {"role": "system", "content": system},
                        {"role": "user", "content": user_text},
                    ],
                    max_tokens=4096,
                    temperature=0.3,
                ),
                timeout=60.0  # 60 second timeout
            )
            
            result = response.choices[0].message.content
            logger.info(f"✓ Groq API call successful (response length: {len(result)})")
            return result
            
        except AuthenticationError as e:
            error_msg = f"Authentication failed: Invalid or expired GROQ_API_KEY. {str(e)}"
            logger.error(error_msg)
            last_error = HTTPException(
                status_code=401,
                detail=error_msg
            )
            # Don't retry on auth error
            break
            
        except RateLimitError as e:
            error_msg = f"Rate limit exceeded: Too many requests to Groq API"
            logger.warning(f"{error_msg}: {str(e)}")
            last_error = HTTPException(
                status_code=429,
                detail=error_msg
            )
            if attempt < retries - 1:
                wait_time = (2 ** attempt)  # exponential backoff
                logger.info(f"Retrying after {wait_time}s...")
                await asyncio.sleep(wait_time)
            
        except asyncio.TimeoutError:
            error_msg = "Groq API call timed out (60s). Try again."
            logger.error(error_msg)
            last_error = HTTPException(
                status_code=408,
                detail=error_msg
            )
            if attempt < retries - 1:
                logger.info(f"Retrying after timeout...")
                await asyncio.sleep(1)
                
        except APIError as e:
            error_msg = f"Groq API error: {str(e)}"
            logger.error(error_msg)
            last_error = HTTPException(
                status_code=502,
                detail=error_msg
            )
            if attempt < retries - 1:
                logger.info(f"Retrying after API error...")
                await asyncio.sleep(1)
                
        except Exception as e:
            error_msg = f"Unexpected error calling Groq: {type(e).__name__}: {str(e)}"
            logger.error(error_msg)
            last_error = HTTPException(
                status_code=500,
                detail=error_msg
            )
            if attempt < retries - 1:
                logger.info(f"Retrying after unexpected error...")
                await asyncio.sleep(1)
    
    # All retries exhausted
    if isinstance(last_error, HTTPException):
        raise last_error
    raise HTTPException(
        status_code=502,
        detail=last_error or "Failed to get response after all retries"
    )


# ---------- Routes ----------
@api_router.get("/")
async def root():
    """Health check and server info."""
    return {
        "status": "ok",
        "service": "Aureum AI Stock Research Desk",
        "model": MODEL_NAME,
        "demo_mode": DEMO_MODE,
        "mongodb_available": _mongo_available,
        "groq_key_set": bool(GROQ_API_KEY),
    }


@api_router.post("/analyze")
async def analyze(req: AnalyzeRequest):
    """Analyze a stock and return comprehensive research data."""
    try:
        logger.info(f"📊 Analyzing: {req.query} (market: {req.market})")

        # Validate request
        query = req.query.strip()
        if not query:
            raise HTTPException(400, "query cannot be empty")

        # Build the analysis data
        if DEMO_MODE:
            logger.info("Using DEMO MODE (mock data)")
            data = _demo_analysis(query)
        else:
            try:
                # ── Step 1: resolve ticker symbol ──────────────────────────────
                ticker_sym = await _resolve_ticker(query, req.market)

                # ── Step 2: fetch live fundamentals from Yahoo Finance ─────────
                live_ratios = {}
                if ticker_sym:
                    # Run in a thread pool executor to avoid blocking the event loop
                    loop = asyncio.get_event_loop()
                    live_ratios = await loop.run_in_executor(None, _fetch_live_ratios, ticker_sym)
                    logger.info(f"Live ratios for {ticker_sym}: {live_ratios}")
                else:
                    logger.warning(f"Could not resolve ticker for '{query}', skipping live data fetch")

                # ── Step 3: build grounded prompt ──────────────────────────────
                def _r(key):
                    """Return ratio value or 'N/A (estimate)'."""
                    v = live_ratios.get(key)
                    return v if v else "N/A (estimate with ~ prefix)"

                live_data_block = f"""LIVE FINANCIAL DATA (Yahoo Finance, fetched now — use these exact values in the ratios field):
  Ticker   : {live_ratios.get('ticker_resolved', ticker_sym or 'unknown')}
  P/E      : {_r('pe')}
  ROE      : {_r('roe')}
  ROCE     : {_r('roce')}
  D/E      : {_r('debt_to_equity')}
  Rev YoY  : {_r('revenue_growth_yoy')}
  Margin   : {_r('profit_margin')}
  Div Yield: {_r('dividend_yield')}
"""

                market_hint = (
                    f"Market hint: {req.market}."
                    if req.market and req.market != "auto"
                    else "Infer market (India NSE/BSE vs US) from the query."
                )
                prompt = f"""Analyse the stock: "{query}".
{market_hint}

{live_data_block}
Return ONLY valid JSON matching this exact schema (no extra keys, no prose outside JSON):
{ANALYSIS_SCHEMA}

IMPORTANT: Copy the LIVE FINANCIAL DATA values EXACTLY into the ratios fields.
For any ratio marked 'N/A (estimate with ~ prefix)', use your knowledge with a ~ prefix.
Keep bullets crisp. Use the resolved ticker above."""

                raw = await _call_ai(ANALYSIS_SYSTEM, prompt)
                data = _parse_json(raw)

                # ── Step 4: override ratios with live data (ground truth) ──────
                # The LLM may still hallucinate ratios even when instructed.
                # We forcefully override with yfinance values for any available field.
                if live_ratios and "ratios" in data:
                    ratio_map = {
                        "pe": "pe",
                        "roe": "roe",
                        "roce": "roce",
                        "debt_to_equity": "debt_to_equity",
                        "revenue_growth_yoy": "revenue_growth_yoy",
                        "profit_margin": "profit_margin",
                        "dividend_yield": "dividend_yield",
                    }
                    for yf_key, schema_key in ratio_map.items():
                        live_val = live_ratios.get(yf_key)
                        if live_val:  # only override if we actually have a live value
                            data["ratios"][schema_key] = live_val

                # Attach data source metadata
                data["_data_source"] = (
                    f"Yahoo Finance live + Groq/{MODEL_NAME} narrative"
                    if live_ratios.get("pe") or live_ratios.get("roe")
                    else f"Groq/{MODEL_NAME} (live data unavailable for this ticker)"
                )

                logger.info(f"✓ Analysis completed for {query} (ticker: {ticker_sym})")

            except HTTPException as e:
                # Re-raise HTTP exceptions (auth, rate limit, timeout, etc.)
                logger.error(f"Groq API error: {e.detail}")
                raise e
            except ValueError as e:
                # JSON parsing errors
                error_msg = f"Failed to parse AI response: {str(e)}"
                logger.error(error_msg)
                raise HTTPException(502, error_msg)
            except Exception as e:
                # Unexpected errors
                error_msg = f"Unexpected error during analysis: {type(e).__name__}: {str(e)}"
                logger.error(error_msg, exc_info=True)
                raise HTTPException(502, error_msg)

        record = {
            "id": str(uuid.uuid4()),
            "query": query,
            "market": req.market,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "data": data,
        }

        # Always store in memory first — this is the primary store
        _cache_analysis(record)
        logger.debug(f"Cached analysis: {record['id']}")

        # Try MongoDB in the background (fire and forget style, non-blocking)
        db = await _get_db()
        if db is not None:
            try:
                await db.analyses.insert_one(dict(record))
                logger.debug(f"Stored analysis to MongoDB: {record['id']}")
            except Exception as db_err:
                logger.warning(f"MongoDB write error (non-fatal): {db_err}")

        return record
        
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        error_msg = f"Unexpected error in /analyze endpoint: {type(e).__name__}: {str(e)}"
        logger.error(error_msg, exc_info=True)
        raise HTTPException(500, error_msg)


@api_router.get("/analyses/recent")
async def recent_analyses(limit: int = 12):
    # Try MongoDB first
    db = await _get_db()
    if db is not None:
        try:
            docs = (
                await db.analyses.find({}, {"_id": 0})
                .sort("created_at", -1)
                .to_list(limit)
            )
            if docs:
                return [
                    {
                        "id": d["id"],
                        "query": d["query"],
                        "ticker": d.get("data", {}).get("ticker"),
                        "name": d.get("data", {}).get("name"),
                        "ai_score": d.get("data", {}).get("ai_score"),
                        "verdict": d.get("data", {}).get("verdict"),
                        "created_at": d["created_at"],
                    }
                    for d in docs
                ]
        except Exception as db_err:
            logger.warning(f"MongoDB read error — falling back to memory: {db_err}")

    # Fallback: in-memory cache (most recent first)
    items = list(reversed(list(_analysis_cache.values())))[:limit]
    return [
        {
            "id": d["id"],
            "query": d["query"],
            "ticker": d.get("data", {}).get("ticker"),
            "name": d.get("data", {}).get("name"),
            "ai_score": d.get("data", {}).get("ai_score"),
            "verdict": d.get("data", {}).get("verdict"),
            "created_at": d["created_at"],
        }
        for d in items
    ]


@api_router.get("/analysis/{analysis_id}")
async def get_analysis(analysis_id: str):
    # Check in-memory cache FIRST (fastest, always available)
    cached = _analysis_cache.get(analysis_id)
    if cached:
        return cached

    # Try MongoDB
    db = await _get_db()
    if db is not None:
        try:
            doc = await db.analyses.find_one({"id": analysis_id}, {"_id": 0})
            if doc:
                _cache_analysis(doc)  # warm local cache
                return doc
        except Exception as db_err:
            logger.warning(f"MongoDB read error: {db_err}")

    raise HTTPException(404, "Analysis not found")


# ---------- Portfolio ----------
@api_router.get("/portfolio/holdings", response_model=List[Holding])
async def list_holdings():
    db = await _get_db()
    if db is not None:
        try:
            docs = (
                await db.holdings.find({}, {"_id": 0})
                .sort("added_at", -1)
                .to_list(1000)
            )
            return docs
        except Exception as db_err:
            logger.warning(f"MongoDB read error — falling back to memory: {db_err}")

    # Fallback: in-memory
    return list(reversed(list(_holdings_cache.values())))


@api_router.post("/portfolio/holdings", response_model=Holding)
async def add_holding(h: HoldingCreate):
    obj = Holding(**h.model_dump())
    obj_dict = obj.model_dump()

    # Always save to memory
    _cache_holding(obj_dict)

    db = await _get_db()
    if db is not None:
        try:
            await db.holdings.insert_one(obj_dict)
        except Exception as db_err:
            logger.warning(f"MongoDB write error (non-fatal): {db_err}")
    return obj


@api_router.delete("/portfolio/holdings/{holding_id}")
async def delete_holding(holding_id: str):
    # Remove from memory cache
    _holdings_cache.pop(holding_id, None)

    db = await _get_db()
    if db is not None:
        try:
            res = await db.holdings.delete_one({"id": holding_id})
            if res.deleted_count == 0 and holding_id not in _holdings_cache:
                raise HTTPException(404, "Holding not found")
        except HTTPException:
            raise
        except Exception as db_err:
            logger.warning(f"MongoDB delete error: {db_err}")

    return {"ok": True}


@api_router.post("/portfolio/evaluate")
async def evaluate_vs_portfolio(req: EvaluateRequest):
    """Evaluate a stock against current portfolio holdings."""
    try:
        if not req.query or not req.query.strip():
            raise HTTPException(400, "query cannot be empty")
        
        logger.info(f"📈 Evaluating: {req.query}")
        
        holdings = []
        db = await _get_db()
        if db is not None:
            try:
                holdings = await db.holdings.find({}, {"_id": 0}).to_list(500)
            except Exception as e:
                logger.warning(f"MongoDB read error in evaluate: {e}")
                holdings = list(_holdings_cache.values())
        else:
            holdings = list(_holdings_cache.values())

        if DEMO_MODE:
            logger.info("Using DEMO MODE for portfolio evaluation")
            data = _demo_evaluation(req.query)
            return {"query": req.query, "holdings_count": len(holdings), "evaluation": data}

        holdings_summary = [
            {"ticker": h["ticker"], "name": h["name"], "qty": h["quantity"], "avg": h["avg_price"]}
            for h in holdings
        ]

        system = """You are a portfolio strategist. Given a user's current holdings and a stock
of interest, provide a sharp decision-grade assessment. Respond ONLY in valid JSON."""

        schema = """{
  "is_held": true | false,
  "headline": "One sharp sentence verdict",
  "impact": ["3-5 bullets: concentration, sector tilt, correlation, diversification impact"],
  "recommendation": "ADD | AVOID | INCREASE | TRIM | HOLD",
  "position_sizing_pct": "e.g. 3-5% of portfolio, or 0 if avoid",
  "reasoning": "2-3 sentence clear rationale"
}"""

        prompt = f"""Stock under consideration: "{req.query}"

Current holdings (may be empty):
{json.dumps(holdings_summary, indent=2)}

Return ONLY valid JSON with this schema:
{schema}"""

        try:
            raw = await _call_ai(system, prompt)
            data = _parse_json(raw)
            logger.info(f"✓ Portfolio evaluation completed for {req.query}")
        except HTTPException as e:
            logger.error(f"Groq API error during evaluation: {e.detail}")
            raise e
        except ValueError as e:
            error_msg = f"Failed to parse AI response: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(502, error_msg)
        except Exception as e:
            error_msg = f"Unexpected error during evaluation: {type(e).__name__}: {str(e)}"
            logger.error(error_msg, exc_info=True)
            raise HTTPException(502, error_msg)

        return {"query": req.query, "holdings_count": len(holdings), "evaluation": data}
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = f"Unexpected error in /portfolio/evaluate: {type(e).__name__}: {str(e)}"
        logger.error(error_msg, exc_info=True)
        raise HTTPException(500, error_msg)


# ---------- App setup ----------
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
