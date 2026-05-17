"""Twilio Programmable Voice helper.
Supports both inline TwiML (preferred, no webhook needed) and url-based TwiML.
"""
from __future__ import annotations
import os
import logging
from twilio.rest import Client

logger = logging.getLogger(__name__)

_client: Client | None = None


def get_client() -> Client:
    global _client
    if _client is None:
        sid = os.environ.get("TWILIO_ACCOUNT_SID")
        token = os.environ.get("TWILIO_AUTH_TOKEN")
        if not sid or not token:
            raise RuntimeError("Twilio credentials not configured")
        _client = Client(sid, token)
    return _client


def get_from_number() -> str:
    num = os.environ.get("TWILIO_PHONE_NUMBER")
    if not num:
        raise RuntimeError("TWILIO_PHONE_NUMBER not configured")
    return num


def make_call_with_twiml(to_number: str, twiml_xml: str) -> dict:
    """Place an outbound call using inline TwiML (no webhook).

    This avoids any public-URL / reverse-proxy issues — Twilio executes
    the provided TwiML directly without needing to fetch it.
    """
    client = get_client()
    from_num = get_from_number()
    logger.info("[Twilio] placing outbound call to=%s from=%s twiml_len=%d", to_number, from_num, len(twiml_xml))
    call = client.calls.create(
        to=to_number,
        from_=from_num,
        twiml=twiml_xml,
    )
    logger.info("[Twilio] call created sid=%s status=%s", call.sid, call.status)
    return {"call_sid": call.sid, "status": call.status, "to": to_number}


def make_call_with_url(to_number: str, twiml_url: str) -> dict:
    """Legacy: place an outbound call pointing Twilio to a webhook URL."""
    client = get_client()
    from_num = get_from_number()
    logger.info("[Twilio] placing call (webhook) to=%s url=%s", to_number, twiml_url)
    call = client.calls.create(
        to=to_number,
        from_=from_num,
        url=twiml_url,
        method="GET",
    )
    return {"call_sid": call.sid, "status": call.status, "to": to_number}
