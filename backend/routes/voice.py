"""Voice Clarification routes (Twilio outbound call + TwiML webhook).

Strategy: place the outbound call with INLINE TwiML so Twilio doesn't need to
fetch a webhook URL from inside the Kubernetes cluster (which previously failed
with HTTP 403 because request.base_url resolved to an internal hostname).
We still expose /api/voice/twiml as a publicly browseable debug endpoint and
/api/voice/test as a minimal fallback you can hit in the browser.
"""
from __future__ import annotations
import logging
import re
from fastapi import APIRouter, HTTPException, Depends, Response, Query
from fastapi.concurrency import run_in_threadpool
from motor.motor_asyncio import AsyncIOMotorDatabase
from twilio.twiml.voice_response import VoiceResponse

from services import twilio_client
from models import VoiceCallRequest, VoiceCallResponse

logger = logging.getLogger("artic.voice")

# Twilio <Say> hard cap is 4096 chars per verb; we stay well below.
MAX_TTS_CHARS = 2400

# Use a basic Twilio voice that works on every account including trial.
# (Polly.* voices require add-on capabilities not always available on trial accounts.)
TWILIO_VOICE = "alice"
TWILIO_LANG = "en-US"


def _sanitize_for_tts(text: str) -> str:
    """Replace characters that read poorly in TTS or could break TwiML escaping edge cases."""
    if not text:
        return ""
    # Replace currency
    text = re.sub(r"\$([\d,]+(?:\.\d+)?)", r"\1 dollars", text)
    # Replace percent symbol when adjacent to digits
    text = re.sub(r"(\d)\s*%", r"\1 percent", text)
    # Collapse repeated whitespace
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _build_explanation_text(doc: dict) -> str:
    risk = doc.get("risk") or {}
    overall = (risk.get("overall_level") or "UNKNOWN").lower()
    score = risk.get("overall_score", 0)
    headline = risk.get("headline", "") or ""
    doc_type = doc.get("document_type", "this contract")

    parts = [
        f"Hello. This is Artic, your A.I. contract intelligence copilot, calling about {doc_type}.",
        f"The overall risk level is {overall}, with a score of {score} out of 100.",
    ]
    if headline:
        parts.append(headline)

    critical = [c for c in (doc.get("clauses") or []) if c.get("risk_level") in ("CRITICAL", "HIGH")][:3]
    if critical:
        parts.append("Here are the top risks you should know about.")
        for i, c in enumerate(critical, 1):
            parts.append(f"Risk {i}. {c.get('title') or 'Clause'}. {c.get('summary') or ''}")

    recs = doc.get("recommendations") or []
    top_recs = [r for r in recs if r.get("priority") == "P0"][:2] or recs[:1]
    if top_recs:
        parts.append("Here is what we recommend you negotiate.")
        for r in top_recs:
            sug = r.get("suggestion") or ""
            if sug:
                parts.append(sug)

    parts.append(
        "For the full analysis, including reasoning and safer alternative language, please return to the "
        "Artic dashboard. This call is not legal advice. Goodbye."
    )

    raw = " ".join(p for p in parts if p)
    cleaned = _sanitize_for_tts(raw)
    return cleaned[:MAX_TTS_CHARS]


def _build_twiml_for_contract(doc: dict) -> str:
    text = _build_explanation_text(doc)
    vr = VoiceResponse()
    vr.say(text, voice=TWILIO_VOICE, language=TWILIO_LANG)
    xml = str(vr)
    logger.info("[Voice] built TwiML len=%d preview=%s", len(xml), text[:120].replace("\n", " "))
    return xml


def _build_fallback_twiml(message: str) -> str:
    vr = VoiceResponse()
    vr.say(message, voice=TWILIO_VOICE, language=TWILIO_LANG)
    return str(vr)


def get_router(get_db) -> APIRouter:
    router = APIRouter()

    @router.post("/voice/call", response_model=VoiceCallResponse)
    async def start_call(
        payload: VoiceCallRequest,
        db: AsyncIOMotorDatabase = Depends(get_db),
    ):
        logger.info("[Voice] /voice/call request contract_id=%s phone=%s", payload.contract_id, payload.phone_number)

        if not payload.phone_number.startswith("+"):
            raise HTTPException(status_code=400, detail="Phone number must be in E.164 format (e.g. +14155551234)")

        doc = await db.contracts.find_one({"id": payload.contract_id}, {"_id": 0})
        if not doc:
            logger.warning("[Voice] contract not found id=%s", payload.contract_id)
            raise HTTPException(status_code=404, detail="Contract not found")

        try:
            twiml_xml = _build_twiml_for_contract(doc)
        except Exception as e:
            logger.exception("[Voice] failed to build TwiML")
            raise HTTPException(status_code=500, detail=f"Failed to build TwiML: {e}")

        try:
            result = await run_in_threadpool(
                twilio_client.make_call_with_twiml, payload.phone_number, twiml_xml
            )
        except Exception as e:
            logger.exception("[Voice] Twilio call failed")
            raise HTTPException(status_code=502, detail=f"Twilio error: {e}")

        return VoiceCallResponse(**result)

    @router.api_route("/voice/twiml", methods=["GET", "POST"])
    async def voice_twiml(
        contract_id: str = Query(...),
        db: AsyncIOMotorDatabase = Depends(get_db),
    ):
        """Publicly browseable TwiML for the given contract. Kept for debug & manual inspection.
        The outbound call flow no longer relies on this endpoint."""
        logger.info("[Voice] /voice/twiml fetched contract_id=%s", contract_id)
        doc = await db.contracts.find_one({"id": contract_id}, {"_id": 0})
        if not doc:
            xml = _build_fallback_twiml(
                "Sorry, we could not find the requested contract analysis. Goodbye."
            )
            return Response(content=xml, media_type="application/xml")

        try:
            xml = _build_twiml_for_contract(doc)
        except Exception:
            logger.exception("[Voice] /voice/twiml build error")
            xml = _build_fallback_twiml(
                "An internal error occurred while preparing your contract summary. Goodbye."
            )
            return Response(content=xml, media_type="application/xml", status_code=500)

        return Response(content=xml, media_type="application/xml")

    @router.api_route("/voice/test", methods=["GET", "POST"])
    async def voice_test():
        """Minimal fallback TwiML for debugging.
        Open in browser: GET https://<your-host>/api/voice/test → should return valid TwiML XML.
        """
        logger.info("[Voice] /voice/test reached")
        xml = _build_fallback_twiml(
            "Artic A.I. voice assistant is working correctly. This is a test call."
        )
        return Response(content=xml, media_type="application/xml")

    @router.post("/voice/test-call")
    async def voice_test_call(payload: dict):
        """Place a minimal test call (no contract needed) to verify Twilio voice E2E."""
        phone = payload.get("phone_number") or ""
        if not phone.startswith("+"):
            raise HTTPException(status_code=400, detail="Phone must be E.164 (e.g. +14155551234)")

        xml = _build_fallback_twiml(
            "Artic A.I. voice assistant is working correctly. The Twilio integration is healthy."
        )
        logger.info("[Voice] /voice/test-call to=%s twiml_len=%d", phone, len(xml))
        try:
            result = await run_in_threadpool(twilio_client.make_call_with_twiml, phone, xml)
        except Exception as e:
            logger.exception("[Voice] test call failed")
            raise HTTPException(status_code=502, detail=f"Twilio error: {e}")
        return result

    return router
