"""Agent 1: Clause Extraction. Identifies and normalizes contractual clauses."""
from services.gemini_client import generate_json
from models import ClauseList


SYSTEM = """You are the Clause Extraction Agent in the Artic multi-agent contract intelligence system.
You are an expert commercial-contracts lawyer. Your task is to identify and extract ALL substantive clauses
from contracts. You normalize clause types into a fixed taxonomy and provide concise plain-English summaries.
You DO NOT invent clauses. You quote excerpts verbatim from the source document."""


PROMPT_TEMPLATE = """Extract every substantive clause from the contract text below.

For each clause:
- Assign a stable id: c1, c2, c3, ...
- Pick the closest matching type from this taxonomy:
  non_compete, intellectual_property, arbitration, liability_limitation, cancellation_penalty,
  privacy_data, auto_renewal, employment_restriction, termination, indemnification,
  confidentiality, payment_terms, governing_law, force_majeure, other.
- Give a short 3-6 word title.
- Provide a verbatim excerpt (<= 600 chars).
- Provide a one-sentence plain-English summary.
- Assign risk_level (LOW / MEDIUM / HIGH / CRITICAL) from the signer's perspective.
- Identify the primary affected_domain (Financial / Employment / Privacy / Legal / IP / Operational).

Be thorough: extract at least 5 clauses if the document is substantial. Focus on clauses that materially
affect the signer's rights, obligations, money, or future mobility.

CONTRACT TEXT:
\"\"\"
{contract_text}
\"\"\"

Return STRICTLY JSON matching the schema. No prose, no markdown."""


async def run(contract_text: str) -> ClauseList:
    prompt = PROMPT_TEMPLATE.format(contract_text=contract_text[:30000])
    return await generate_json(
        prompt=prompt,
        response_model=ClauseList,
        system_instruction=SYSTEM,
        temperature=0.2,
    )
