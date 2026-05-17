"""Agent 6: Document Typing. Identifies the type of legal document."""
from pydantic import BaseModel, Field
from services.gemini_client import generate_json


class DocumentType(BaseModel):
    document_type: str = Field(description="Short label e.g. 'Employment Agreement', 'NDA', 'Privacy Policy'.")
    confidence: float = Field(ge=0, le=1)


SYSTEM = "You are an expert document classifier for legal and quasi-legal documents."


PROMPT_TEMPLATE = """Classify the following document. Return a short human-readable label and confidence.

Likely categories include: Employment Agreement, Freelance / Contractor Agreement, Vendor Agreement,
Subscription Terms, Privacy Policy, Rental / Lease Agreement, Platform Terms of Service, NDA, MSA,
SaaS Subscription, Loan Agreement, Other.

DOCUMENT TEXT (truncated):
\"\"\"
{contract_text}
\"\"\"

Return STRICTLY JSON."""


async def run(contract_text: str) -> DocumentType:
    prompt = PROMPT_TEMPLATE.format(contract_text=contract_text[:6000])
    return await generate_json(
        prompt=prompt,
        response_model=DocumentType,
        system_instruction=SYSTEM,
        temperature=0.1,
    )
