"""Agent 2: Risk Classification. Aggregates per-clause risk into a domain breakdown + overall score."""
from services.gemini_client import generate_json
from models import RiskBreakdown, ClauseList


SYSTEM = """You are the Risk Classification Agent in the Artic multi-agent contract intelligence system.
You synthesize per-clause risks into a multi-domain risk breakdown and a single calibrated overall_score
(0 = safe, 100 = catastrophic). Be conservative: do not overstate. CRITICAL is reserved for clauses that
could permanently impair the signer's livelihood, freedom, or finances."""


PROMPT_TEMPLATE = """Given the list of extracted clauses (with per-clause risk levels), produce a domain-level
risk breakdown for the entire contract:

- financial_risk, employment_risk, privacy_risk, legal_risk, ip_risk, operational_risk
  (each LOW / MEDIUM / HIGH / CRITICAL)
- overall_score (integer 0-100)
- overall_level
- headline: one punchy sentence summarizing the contract's risk posture for the signer.

Scoring guidance:
- 0-25 LOW: standard, balanced terms
- 26-50 MEDIUM: some unfavourable terms, generally acceptable with minor pushback
- 51-75 HIGH: substantively one-sided, real exposure, requires negotiation
- 76-100 CRITICAL: includes catastrophic, exploitative, or rights-stripping terms

EXTRACTED CLAUSES (JSON):
{clauses_json}

Return STRICTLY JSON matching the schema."""


async def run(clauses: ClauseList) -> RiskBreakdown:
    prompt = PROMPT_TEMPLATE.format(clauses_json=clauses.model_dump_json())
    return await generate_json(
        prompt=prompt,
        response_model=RiskBreakdown,
        system_instruction=SYSTEM,
        temperature=0.2,
    )
