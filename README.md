# Artic — Multi-Agent Contract Intelligence

A full-stack AI-powered contract analysis platform that deploys six specialized agents to read contracts like a lawyer would—spotting exploitative language, simulating real-world consequences, and writing safer alternative clauses.

## Features

- **Clause-level Intelligence**: Extract and categorize non-competes, IP grabs, arbitration traps, and auto-renewals verbatim
- **Multi-domain Risk Score**: Calibrated risk assessment across Financial, Employment, Privacy, Legal, IP, and Operational domains
- **Scenario Simulation**: Concrete narratives of real-world enforcement scenarios
- **Negotiation Copilot**: Drop-in safer alternative language for counter-offers
- **Voice Clarification**: Optional Twilio-powered phone calls to read out risks
- **Plain-English Reasoning**: No keyword theater—just rigorous legal inference

## Architecture

### Backend (FastAPI)
- Multi-agent orchestration pipeline powered by Google Gemini 2.5 Flash
- MongoDB for contract history (with in-memory fallback)
- Twilio integration for voice clarification
- Serves the built React frontend directly

### Frontend (React + Craco + Tailwind)
- Landing page with feature highlights
- Dashboard with three-panel contract review UI
- Document viewer, clause intelligence, and risk analysis panels
- History management and real-time upload progress

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+
- Google Gemini API key (with billing or within free tier quota)
- (Optional) MongoDB running on `localhost:27017`

### Setup

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env  # Update with your API keys
python -m uvicorn server:app --reload --port 8001
```

**Frontend:**
```bash
cd frontend
npm install
REACT_APP_BACKEND_URL=http://localhost:8001 npm start
```

Then open http://localhost:3000 in your browser.

## Environment Variables

### Backend (`.env`)
```
GEMINI_API_KEY=your_google_gemini_api_key
MONGO_URL=mongodb://localhost:27017
DB_NAME=artic_db
CORS_ORIGINS=*
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Frontend (`.env`)
```
REACT_APP_BACKEND_URL=http://localhost:8001
```

## Deployment to Google Cloud Run

The project includes a multi-stage Docker build that bundles the frontend and backend into a single container.

### One-command deployment:
```bash
gcloud run deploy artic \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=YOUR_KEY,CORS_ORIGINS=* \
  --memory 2Gi \
  --cpu 2
```

Or with MongoDB persistence:
```bash
gcloud run deploy artic \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=YOUR_KEY,MONGO_URL=YOUR_MONGO_URI,DB_NAME=artic_db,CORS_ORIGINS=* \
  --memory 2Gi \
  --cpu 2
```

The app will build the frontend and run it on port 8080 (Cloud Run default).

## Project Structure

```
.
├── backend/
│   ├── agents/              # Multi-agent pipeline
│   ├── routes/              # FastAPI route handlers
│   ├── services/            # Gemini, Twilio, document parsing
│   ├── workflows/           # Analysis orchestration
│   ├── models.py            # Pydantic schemas
│   ├── server.py            # FastAPI app
│   ├── requirements.txt      # Dev + test dependencies
│   └── requirements-prod.txt # Production runtime only
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Route pages
│   │   ├── lib/             # API client, utils
│   │   └── App.js
│   └── package.json
├── Dockerfile               # Multi-stage build (frontend + backend)
├── .dockerignore
├── .gitignore
└── README.md
```

## API Endpoints

### Contract Analysis
- `POST /api/analyze` — Upload and analyze a contract (PDF/DOCX/TXT, max 10MB)
- `GET /api/contracts` — List recent analyses (up to 50)
- `GET /api/contracts/{id}` — Fetch a specific analysis
- `DELETE /api/contracts/{id}` — Delete a contract from history

### Voice
- `POST /api/voice/call` — Place an outbound call to read contract risks
- `GET /api/voice/twiml` — Fetch TwiML for a contract (debug endpoint)
- `POST /api/voice/test-call` — Test call without a contract

### Health
- `GET /api/health` — Health check
- `GET /api/` — Service info

## Notes

### Gemini API Quota
- **Free tier**: 5 requests/min, 20 generations/day
- Each contract analysis ≈ 6 Gemini calls
- If quota exhausted, enable billing at https://aistudio.google.com/apikey or wait until midnight Pacific time

### MongoDB Fallback
If MongoDB is unavailable, the app uses an in-memory database. Analyses complete normally but won't persist after restart. For production, connect a real MongoDB instance.

## License

Proprietary — Artic Contract Intelligence

## Support

For issues or questions, refer to the project documentation or contact the development team.
