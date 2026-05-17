"""Shared pytest fixtures for Artic backend tests."""
import os
import io
import pytest
import requests

# Use internal URL for analyze tests to avoid ingress timeouts (~100s),
# external URL is also tested for /api/ and /api/health smoke checks.
INTERNAL_URL = "http://localhost:8001"


def _read_frontend_url():
    try:
        with open("/app/frontend/.env") as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    return line.split("=", 1)[1].strip().strip('"').rstrip("/")
    except FileNotFoundError:
        return ""
    return ""


EXTERNAL_URL = os.environ.get("REACT_APP_BACKEND_URL", _read_frontend_url()).rstrip("/")


@pytest.fixture(scope="session")
def base_url():
    return INTERNAL_URL


@pytest.fixture(scope="session")
def external_url():
    return EXTERNAL_URL


@pytest.fixture(scope="session")
def sample_contract_text():
    with open("/tmp/sample_contract.txt", "r") as f:
        return f.read()


@pytest.fixture(scope="session")
def sample_contract_bytes(sample_contract_text):
    return sample_contract_text.encode("utf-8")


@pytest.fixture(scope="session")
def docx_bytes(sample_contract_text):
    from docx import Document
    doc = Document()
    for para in sample_contract_text.split("\n"):
        if para.strip():
            doc.add_paragraph(para)
    bio = io.BytesIO()
    doc.save(bio)
    bio.seek(0)
    return bio.read()


@pytest.fixture(scope="session")
def pdf_bytes(sample_contract_text):
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    bio = io.BytesIO()
    c = canvas.Canvas(bio, pagesize=letter)
    width, height = letter
    y = height - 40
    for line in sample_contract_text.split("\n"):
        if y < 40:
            c.showPage()
            y = height - 40
        # Truncate very long lines so reportlab does not overflow
        c.drawString(40, y, line[:110])
        y -= 12
    c.save()
    bio.seek(0)
    return bio.read()


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    return s
