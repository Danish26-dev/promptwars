"""End-to-end backend tests for Artic Contract Intelligence.

Run order matters (pytest collects in file order). We:
  1. Smoke test health endpoints.
  2. Run a SINGLE /api/analyze with .txt and share the contract_id across
     subsequent tests (voice, list, get, delete, twiml) to avoid Gemini
     free-tier rate-limit churn.
  3. Run lightweight validation tests (empty file, .doc) that do NOT hit
     Gemini.
  4. Optionally run .docx and .pdf analyze tests with 60s+ spacing.
"""
import os
import time
import pytest
import requests

# ---------- shared state across tests ----------
_shared = {"txt_contract_id": None}


# =========================================================
# 1. SMOKE TESTS (cheap, hit external proxy too)
# =========================================================
class TestHealth:
    def test_root_internal(self, base_url, session):
        r = session.get(f"{base_url}/api/", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["service"] == "Artic"
        assert data["status"] == "online"
        assert "tagline" in data

    def test_health_internal(self, base_url, session):
        r = session.get(f"{base_url}/api/health", timeout=15)
        assert r.status_code == 200
        assert r.json() == {"status": "ok"}

    def test_root_external_proxy(self, external_url, session):
        if not external_url:
            pytest.skip("REACT_APP_BACKEND_URL not configured")
        r = session.get(f"{external_url}/api/health", timeout=30)
        assert r.status_code == 200
        assert r.json()["status"] == "ok"


# =========================================================
# 2. /api/analyze validation (no Gemini call)
# =========================================================
class TestAnalyzeValidation:
    def test_empty_file_returns_400(self, base_url, session):
        files = {"file": ("empty.txt", b"", "text/plain")}
        r = session.post(f"{base_url}/api/analyze", files=files, timeout=20)
        assert r.status_code == 400, r.text
        assert "empty" in r.text.lower()

    def test_legacy_doc_returns_400(self, base_url, session):
        # Non-empty bytes to bypass empty check; .doc must be rejected.
        files = {"file": ("legacy.doc", b"\xd0\xcf\x11\xe0fake binary content here", "application/msword")}
        r = session.post(f"{base_url}/api/analyze", files=files, timeout=20)
        assert r.status_code == 400, r.text
        body = r.text.lower()
        assert ".doc" in body or "docx" in body or "legacy" in body

    def test_too_short_text_returns_400(self, base_url, session):
        files = {"file": ("tiny.txt", b"too short", "text/plain")}
        r = session.post(f"{base_url}/api/analyze", files=files, timeout=20)
        assert r.status_code == 400


# =========================================================
# 3. The single TXT analyze (heavy — uses Gemini) -> stored id
# =========================================================
class TestAnalyzeTxt:
    def test_analyze_txt_sample_contract(self, base_url, session, sample_contract_bytes):
        files = {"file": ("freelance.txt", sample_contract_bytes, "text/plain")}
        r = session.post(f"{base_url}/api/analyze", files=files, timeout=180)
        assert r.status_code == 200, f"{r.status_code}: {r.text[:600]}"
        data = r.json()

        # Top-level schema
        assert "id" in data and isinstance(data["id"], str) and len(data["id"]) > 0
        assert data["filename"] == "freelance.txt"
        assert isinstance(data["document_type"], str) and len(data["document_type"]) > 0
        assert "raw_text" in data

        # Clauses
        assert isinstance(data["clauses"], list) and len(data["clauses"]) >= 3
        c0 = data["clauses"][0]
        for key in ("id", "type", "title", "excerpt", "summary", "risk_level", "affected_domain"):
            assert key in c0, f"missing clause key {key}"
        assert c0["risk_level"] in ("LOW", "MEDIUM", "HIGH", "CRITICAL")

        # Risk breakdown
        risk = data["risk"]
        for key in ("financial_risk", "employment_risk", "privacy_risk", "legal_risk",
                    "ip_risk", "operational_risk", "overall_score", "overall_level", "headline"):
            assert key in risk, f"missing risk key {key}"
        assert 0 <= risk["overall_score"] <= 100
        assert risk["overall_level"] in ("LOW", "MEDIUM", "HIGH", "CRITICAL")

        # Reasoning, scenarios, recommendations
        assert isinstance(data["reasoning"], list) and len(data["reasoning"]) >= 1
        assert isinstance(data["scenarios"], list) and len(data["scenarios"]) >= 1
        assert isinstance(data["recommendations"], list) and len(data["recommendations"]) >= 1

        # No _id leakage
        assert "_id" not in data

        _shared["txt_contract_id"] = data["id"]
        print(f"\n[TXT] contract_id = {data['id']}  doc_type={data['document_type']}  "
              f"score={risk['overall_score']} ({risk['overall_level']})  "
              f"clauses={len(data['clauses'])}")


# =========================================================
# 4. Contracts list / get / 404 / object-id leakage
# =========================================================
class TestContractsCrud:
    def test_list_contracts_no_id_leak(self, base_url, session):
        cid = _shared.get("txt_contract_id")
        if not cid:
            pytest.skip("No prior TXT analysis")
        r = session.get(f"{base_url}/api/contracts", timeout=20)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        ids = [it["id"] for it in items]
        assert cid in ids, f"Recently analyzed contract {cid} not in list"
        for it in items:
            assert "_id" not in it
            for key in ("id", "filename", "document_type", "overall_score", "overall_level", "created_at"):
                assert key in it

    def test_get_contract_by_id(self, base_url, session):
        cid = _shared.get("txt_contract_id")
        if not cid:
            pytest.skip("No prior TXT analysis")
        r = session.get(f"{base_url}/api/contracts/{cid}", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == cid
        assert "_id" not in data
        # Full ContractAnalysis schema
        for key in ("clauses", "risk", "reasoning", "scenarios", "recommendations", "raw_text"):
            assert key in data

    def test_get_nonexistent_contract_404(self, base_url, session):
        r = session.get(f"{base_url}/api/contracts/does-not-exist-1234", timeout=15)
        assert r.status_code == 404


# =========================================================
# 5. Voice endpoints
# =========================================================
class TestVoice:
    def test_twiml_valid_contract(self, base_url, session):
        cid = _shared.get("txt_contract_id")
        if not cid:
            pytest.skip("No prior TXT analysis")
        r = session.get(f"{base_url}/api/voice/twiml", params={"contract_id": cid}, timeout=20)
        assert r.status_code == 200
        assert "application/xml" in r.headers.get("content-type", "")
        body = r.text
        assert "<Response>" in body
        assert "<Say" in body
        assert "Artic" in body or "risk" in body.lower()

    def test_twiml_invalid_contract_graceful(self, base_url, session):
        r = session.get(f"{base_url}/api/voice/twiml",
                        params={"contract_id": "not-real-id"}, timeout=20)
        assert r.status_code == 200, r.text
        assert "<Response>" in r.text
        assert "could not find" in r.text.lower()

    def test_call_invalid_phone_returns_400(self, base_url, session):
        cid = _shared.get("txt_contract_id")
        if not cid:
            pytest.skip("No prior TXT analysis")
        r = session.post(
            f"{base_url}/api/voice/call",
            json={"contract_id": cid, "phone_number": "15005550006"},  # no +
            timeout=20,
        )
        assert r.status_code == 400
        assert "E.164" in r.text or "+" in r.text

    def test_call_nonexistent_contract_404(self, base_url, session):
        r = session.post(
            f"{base_url}/api/voice/call",
            json={"contract_id": "missing-contract", "phone_number": "+15005550006"},
            timeout=20,
        )
        assert r.status_code == 404

    def test_call_magic_number_returns_sid_or_clear_error(self, base_url, session):
        cid = _shared.get("txt_contract_id")
        if not cid:
            pytest.skip("No prior TXT analysis")
        r = session.post(
            f"{base_url}/api/voice/call",
            json={"contract_id": cid, "phone_number": "+15005550006"},
            timeout=30,
        )
        # Magic number should succeed (200) with a SID; if Twilio surfaces an
        # error (500 with twilio reason) that's also acceptable per request spec.
        assert r.status_code in (200, 500), r.text
        if r.status_code == 200:
            data = r.json()
            assert "call_sid" in data and data["call_sid"].startswith("CA")
            assert data["to"] == "+15005550006"
        else:
            # Must be a clear Twilio error, not a generic 500
            assert "twilio" in r.text.lower() or "error" in r.text.lower()


# =========================================================
# 6. DOCX & PDF analyze (rate-limited — spaced out)
# =========================================================
class TestAnalyzeAlternateFormats:
    def test_analyze_docx(self, base_url, session, docx_bytes):
        # Wait to respect Gemini 5 RPM after the TXT analyze
        time.sleep(65)
        files = {"file": ("freelance.docx", docx_bytes,
                          "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
        r = session.post(f"{base_url}/api/analyze", files=files, timeout=240)
        assert r.status_code == 200, f"{r.status_code}: {r.text[:400]}"
        data = r.json()
        assert data["filename"] == "freelance.docx"
        assert len(data["clauses"]) >= 3
        assert "_id" not in data
        _shared["docx_contract_id"] = data["id"]

    def test_analyze_pdf(self, base_url, session, pdf_bytes):
        time.sleep(65)
        files = {"file": ("freelance.pdf", pdf_bytes, "application/pdf")}
        r = session.post(f"{base_url}/api/analyze", files=files, timeout=240)
        assert r.status_code == 200, f"{r.status_code}: {r.text[:400]}"
        data = r.json()
        assert data["filename"] == "freelance.pdf"
        assert len(data["clauses"]) >= 3
        assert "_id" not in data
        _shared["pdf_contract_id"] = data["id"]


# =========================================================
# 7. DELETE (runs last)
# =========================================================
class TestDelete:
    def test_delete_txt_contract(self, base_url, session):
        cid = _shared.get("txt_contract_id")
        if not cid:
            pytest.skip("No prior TXT analysis")
        r = session.delete(f"{base_url}/api/contracts/{cid}", timeout=15)
        assert r.status_code == 200
        assert r.json().get("deleted") is True
        # Verify it's gone
        r2 = session.get(f"{base_url}/api/contracts/{cid}", timeout=15)
        assert r2.status_code == 404

    def test_delete_nonexistent_contract_404(self, base_url, session):
        r = session.delete(f"{base_url}/api/contracts/never-existed", timeout=15)
        assert r.status_code == 404

    def test_cleanup_alternate_format_contracts(self, base_url, session):
        for key in ("docx_contract_id", "pdf_contract_id"):
            cid = _shared.get(key)
            if cid:
                session.delete(f"{base_url}/api/contracts/{cid}", timeout=15)
