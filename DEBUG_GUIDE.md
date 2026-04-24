# 🔧 Aureum Debugging Guide

## Common 500 Errors & Solutions

### 1. **Authentication Error (401)**
**Message:** "Authentication failed: Invalid or expired GROQ_API_KEY"

**Solutions:**
- Get a FREE Groq API key: https://console.groq.com
- Copy the key and paste it in `backend/.env` → `GROQ_API_KEY=...`
- Or leave it blank to use DEMO MODE (mock data)

### 2. **Rate Limit Error (429)**
**Message:** "Rate limit exceeded: Too many requests to Groq API"

**Solutions:**
- Wait a few seconds and try again
- The app automatically retries with exponential backoff
- Free tier: 14,400 requests/day, ~6000 tokens/min

### 3. **Timeout Error (408)**
**Message:** "Groq API call timed out (60s). Try again."

**Solutions:**
- Check your internet connection
- Check if Groq API is responding: https://status.groq.com
- Try again in a few moments

### 4. **Network Error**
**Message:** "Network Error: No response from server"

**Solutions:**
- Make sure backend server is running: `python -m uvicorn server:app --reload --port 8001`
- Check if frontend proxy is configured: `vite.config.js` should have `/api` proxy to `http://localhost:8001`

### 5. **JSON Parse Error (502)**
**Message:** "Failed to parse AI response"

**Solutions:**
- This is usually a Groq API issue
- Check backend logs for details
- Try again - the retry mechanism should handle it

## Quick Troubleshooting

### Check Backend Health
```bash
curl http://localhost:8001/api/
```

Expected response:
```json
{
  "status": "ok",
  "service": "Aureum AI Stock Research Desk",
  "model": "llama-3.3-70b-versatile",
  "demo_mode": false,
  "mongodb_available": false,
  "groq_key_set": true
}
```

### Check Frontend Connection
Open browser DevTools (F12) → Network tab → Try analyzing a stock
- Look for `/api/analyze` request
- Check the response status and body

### Backend Logs
Look at the backend terminal window for detailed logs:
- `✓` = Success
- `⚠️` = Warning (usually non-fatal)
- `ERROR` = Actual error

### Enable Debug Logging
Backend logs are set to DEBUG level by default.
Look for detailed information about API calls in the backend window.

## Performance Tips

1. **MongoDB (Optional)**: If you want persistence, start MongoDB:
   ```bash
   mongod --dbpath ./data
   ```
   Backend will use local cache if MongoDB is unavailable.

2. **Free Tier Groq Limits**:
   - 14,400 requests/day
   - ~6000 tokens/min
   - Batch similar requests together

3. **Model Choice**:
   - `llama-3.3-70b-versatile` (default) - Best quality, slower
   - `llama-3.1-8b-instant` - Fastest, less detailed
   - `mixtral-8x7b-32768` - Good for long outputs

   Set in `backend/.env` → `MODEL_NAME=...`

## Demo Mode

To run without Groq API key:
1. In `backend/.env`, set: `GROQ_API_KEY=` (leave blank)
2. Backend will use mock data
3. All features work, but with demo responses
4. Perfect for UI/UX testing

## Development Tips

1. **Hot Reload**:
   - Frontend: Vite hot reload works automatically
   - Backend: Using `--reload` flag enables auto-restart on file changes

2. **Testing**: Use the example companies:
   - Reliance Industries
   - HDFC Bank
   - Tata Motors
   - NVIDIA
   - Apple

3. **Environment Variables**:
   - Frontend: `VITE_BACKEND_URL` (in root `.env`)
   - Backend: All settings in `backend/.env`

## When You Still See 500 Error

1. Check backend terminal for the exact error message
2. Note the error type (401, 429, 408, 502, 500)
3. Follow the solution for that error type above
4. If still stuck, restart both services

```bash
# Kill any running services
pkill -f "uvicorn"
pkill -f "vite"

# Start fresh
npm run dev          # Terminal 1
cd backend && python -m uvicorn server:app --reload --port 8001  # Terminal 2
```
