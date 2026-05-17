"""Async Gemini 2.5 Flash helper with structured JSON outputs.
Includes a global concurrency semaphore + automatic 429 retry/backoff
so the multi-agent pipeline stays inside Gemini free-tier rate limits.
"""
from __future__ import annotations
import os
import re
import json
import asyncio
import logging
import random
from typing import Type, TypeVar

from google import genai
from google.genai import types
from google.genai import errors as genai_errors
from pydantic import BaseModel

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)

_client: genai.Client | None = None
MODEL_NAME = "gemini-2.5-flash"

# Free-tier safe: 5 RPM. We cap to 2 concurrent + add small jitter between calls.
_SEM = asyncio.Semaphore(2)


def get_client() -> genai.Client:
    global _client
    if _client is None:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured")
        _client = genai.Client(api_key=api_key)
    return _client


def _parse_retry_seconds(exc: Exception, fallback: float) -> float:
    """Extract suggested retryDelay (in seconds) from Google API quota error if available."""
    msg = str(exc)
    m = re.search(r"retryDelay'?:\s*'?(\d+(?:\.\d+)?)s'?", msg)
    if m:
        try:
            return float(m.group(1)) + 1.0
        except ValueError:
            pass
    m = re.search(r"retry in (\d+(?:\.\d+)?)s", msg, re.IGNORECASE)
    if m:
        try:
            return float(m.group(1)) + 1.0
        except ValueError:
            pass
    return fallback


async def generate_json(
    prompt: str,
    response_model: Type[T],
    *,
    temperature: float = 0.3,
    system_instruction: str | None = None,
    max_retries: int = 4,
) -> T:
    """Call Gemini 2.5 Flash and return a Pydantic-validated structured result."""
    client = get_client()
    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=response_model,
        temperature=temperature,
        system_instruction=system_instruction,
    )

    attempt = 0
    last_err: Exception | None = None
    while attempt <= max_retries:
        async with _SEM:
            try:
                response = await client.aio.models.generate_content(
                    model=MODEL_NAME,
                    contents=prompt,
                    config=config,
                )
                break  # success
            except genai_errors.APIError as e:  # type: ignore[attr-defined]
                status = getattr(e, "code", None) or getattr(e, "status_code", None)
                msg = str(e)
                if status == 429 or "RESOURCE_EXHAUSTED" in msg:
                    # Detect DAILY quota exhaustion — retrying won't help until midnight PT.
                    if "PerDayPerProject" in msg or "PerDay" in msg:
                        logger.error("[Gemini] DAILY quota exhausted — failing fast")
                        raise RuntimeError(
                            "Gemini API daily quota exhausted (free-tier = 20 generations/day). "
                            "Enable billing at https://aistudio.google.com/apikey or wait until midnight Pacific time."
                        ) from e
                    delay = _parse_retry_seconds(e, fallback=12.0 * (attempt + 1))
                    delay = min(delay, 65.0) + random.uniform(0, 1.5)
                    logger.warning("[Gemini] 429 quota — retrying in %.1fs (attempt %d)", delay, attempt + 1)
                    await asyncio.sleep(delay)
                    last_err = e
                    attempt += 1
                    continue
                raise
            except Exception as e:
                # Treat any other transient exception with a single retry
                if attempt < 1:
                    logger.warning("[Gemini] transient error, retrying once: %s", e)
                    await asyncio.sleep(2.0)
                    last_err = e
                    attempt += 1
                    continue
                raise
    else:
        raise last_err if last_err else RuntimeError("Gemini retries exhausted")

    text = (response.text or "").strip()
    if not text:
        raise RuntimeError("Gemini returned empty response")

    try:
        return response_model.model_validate_json(text)
    except Exception:
        cleaned = text.strip("` \n")
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:].strip()
        try:
            data = json.loads(cleaned)
            return response_model.model_validate(data)
        except Exception as e2:
            logger.error("Failed to parse Gemini JSON. Raw: %s", text[:500])
            raise RuntimeError(f"Invalid JSON from Gemini: {e2}") from e2
