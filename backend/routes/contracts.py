"""Contract analysis routes."""
from __future__ import annotations
import logging
from typing import List
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from services.document_parser import extract_text
from workflows.analysis_pipeline import run_full_analysis
from models import ContractAnalysis, ContractSummary

logger = logging.getLogger(__name__)


def get_router(get_db) -> APIRouter:
    router = APIRouter()

    @router.post("/analyze", response_model=ContractAnalysis)
    async def analyze_contract(
        file: UploadFile = File(...),
        db: AsyncIOMotorDatabase = Depends(get_db),
    ):
        if not file.filename:
            raise HTTPException(status_code=400, detail="Filename is required")

        data = await file.read()
        if len(data) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")
        if len(data) > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File too large (max 10MB)")

        try:
            text = extract_text(file.filename, data)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except Exception as e:
            logger.exception("Failed to parse document")
            raise HTTPException(status_code=400, detail=f"Failed to parse document: {e}")

        if len(text.strip()) < 50:
            raise HTTPException(
                status_code=400,
                detail="Could not extract enough readable text from this document.",
            )

        try:
            analysis = await run_full_analysis(file.filename, text)
        except RuntimeError as e:
            msg = str(e)
            if "daily quota" in msg.lower() or "RESOURCE_EXHAUSTED" in msg:
                logger.warning("[Analyze] daily quota exhausted: %s", msg)
                raise HTTPException(status_code=429, detail=msg)
            logger.exception("Analysis pipeline failed")
            raise HTTPException(status_code=500, detail=f"Analysis failed: {e}")
        except Exception as e:
            logger.exception("Analysis pipeline failed")
            raise HTTPException(status_code=500, detail=f"Analysis failed: {e}")

        # Persist to MongoDB - serialize datetime to ISO string
        doc = analysis.model_dump()
        doc["created_at"] = doc["created_at"].isoformat()
        try:
            await db.contracts.insert_one(doc)
        except Exception as e:
            logger.warning(f"[Analyze] Failed to persist contract to database: {e}. Analysis complete but not stored.")
            # Still return the analysis even if storage failed
            pass

        return analysis

    @router.get("/contracts", response_model=List[ContractSummary])
    async def list_contracts(db: AsyncIOMotorDatabase = Depends(get_db)):
        cursor = db.contracts.find(
            {},
            {
                "_id": 0,
                "id": 1,
                "filename": 1,
                "document_type": 1,
                "risk.overall_score": 1,
                "risk.overall_level": 1,
                "created_at": 1,
            },
        ).sort("created_at", -1).limit(50)
        try:
            rows = await cursor.to_list(length=50)
        except Exception as e:
            logger.warning(f"[ListContracts] Failed to query database: {e}. Returning empty list.")
            rows = []
        
        from datetime import datetime
        out = []
        for r in rows:
            risk = r.get("risk") or {}
            ts = r.get("created_at")
            if isinstance(ts, str):
                try:
                    ts = datetime.fromisoformat(ts)
                except Exception:
                    pass
            out.append(
                ContractSummary(
                    id=r["id"],
                    filename=r["filename"],
                    document_type=r["document_type"],
                    overall_score=risk.get("overall_score", 0),
                    overall_level=risk.get("overall_level", "LOW"),
                    created_at=ts,
                )
            )
        return out

    @router.get("/contracts/{contract_id}", response_model=ContractAnalysis)
    async def get_contract(contract_id: str, db: AsyncIOMotorDatabase = Depends(get_db)):
        try:
            doc = await db.contracts.find_one({"id": contract_id}, {"_id": 0})
        except Exception as e:
            logger.warning(f"[GetContract] Failed to query database: {e}.")
            doc = None
        
        if not doc:
            raise HTTPException(status_code=404, detail="Contract not found")
        from datetime import datetime
        if isinstance(doc.get("created_at"), str):
            try:
                doc["created_at"] = datetime.fromisoformat(doc["created_at"])
            except Exception:
                pass
        return ContractAnalysis(**doc)

    @router.delete("/contracts/{contract_id}")
    async def delete_contract(contract_id: str, db: AsyncIOMotorDatabase = Depends(get_db)):
        try:
            result = await db.contracts.delete_one({"id": contract_id})
        except Exception as e:
            logger.warning(f"[DeleteContract] Failed to delete from database: {e}.")
            result = type('Result', (), {'deleted_count': 0})()
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Contract not found")
        return {"deleted": True}

    return router
