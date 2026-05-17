"""Artic — Multi-Agent Contract Intelligence Backend."""
from fastapi import FastAPI, APIRouter, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os
import logging

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")
FRONTEND_BUILD_DIR = (ROOT_DIR.parent / "frontend" / "build").resolve()

# MongoDB with fallback
mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
db_name = os.environ.get("DB_NAME", "artic_db")
mongo_client = None
db = None

# In-memory fallback storage
_memory_store = {}

class MemoryDB:
    """Fallback in-memory database when MongoDB is unavailable."""
    def __init__(self):
        self.contracts = MemoryCollection()

class MemoryCollection:
    """In-memory collection mimicking MongoDB."""
    def __init__(self):
        self._data = {}
    
    async def insert_one(self, doc):
        doc_id = doc.get("id", str(len(self._data)))
        self._data[doc_id] = doc
    
    def find(self, query=None, projection=None):
        return MemoryCursor(list(self._data.values()), projection)
    
    async def find_one(self, query, projection=None):
        for doc in self._data.values():
            if query.get("id") == doc.get("id"):
                return doc
        return None
    
    async def delete_one(self, query):
        for doc_id, doc in list(self._data.items()):
            if query.get("id") == doc.get("id"):
                del self._data[doc_id]
                return type('Result', (), {'deleted_count': 1})()
        return type('Result', (), {'deleted_count': 0})()

class MemoryCursor:
    """Cursor-like wrapper for in-memory queries."""
    def __init__(self, data, projection=None):
        self.data = data or []
        self.projection = projection or {}
    
    def sort(self, key, direction=-1):
        if isinstance(key, str):
            self.data = sorted(self.data, key=lambda x: x.get(key, ""), reverse=direction == -1)
        return self
    
    def limit(self, count):
        self.data = self.data[:count]
        return self
    
    async def to_list(self, length=None):
        return self.data[:length] if length else self.data

# Try MongoDB; fall back to memory
try:
    mongo_client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=2000)
    db = mongo_client[db_name]
    logger_temp = logging.getLogger("artic")
    logger_temp.info("[Startup] MongoDB connected successfully.")
except Exception as e:
    logger_temp = logging.getLogger("artic")
    logger_temp.warning(f"[Startup] MongoDB unavailable ({e}). Using in-memory storage. Data will not persist.")
    mongo_client = None
    db = MemoryDB()


def get_db():
    return db


# Routers
from routes.contracts import get_router as contracts_router
from routes.voice import get_router as voice_router

app = FastAPI(title="Artic - Multi-Agent Contract Intelligence", version="1.0.0")
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"service": "Artic", "status": "online", "tagline": "Understand what you're signing before it signs your future away."}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


api_router.include_router(contracts_router(get_db))
api_router.include_router(voice_router(get_db))
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

if FRONTEND_BUILD_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_BUILD_DIR / "static")), name="static")

    @app.get("/{path:path}")
    async def spa_fallback(path: str, request: Request):
        if path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        index_path = FRONTEND_BUILD_DIR / "index.html"
        if index_path.exists():
            return FileResponse(index_path)
        return {"detail": "Frontend build not found"}

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("artic")


@app.on_event("shutdown")
async def shutdown_db_client():
    if mongo_client:
        mongo_client.close()
