"""Agent 5: Negotiation Recommendation. Actionable redlines + safer alternatives."""
from services.gemini_client import generate_json
from models import RecommendationList, ClauseList, ReasoningList


SYSTEM = """You are the Recommendation Agent in the Artic multi-agent contract intelligence system.
You produce concrete, prioritized negotiation recommendations with drop-in safer alternative language
the signer can paste into a counter-offer."""


PROMPT_TEMPLATE = """Produce 3-6 prioritized negotiation recommendations for the signer.

For each recommendation:
- clause_id: optional reference to the targeted clause
- issue: short statement of the problem
- suggestion: concrete negotiation ask in plain English (e.g. 'Reduce non-compete from 24 months to 6 months,
  limited to direct competitors in the SaaS analytics space.')
- safer_alternative_language: 1-3 sentences of drop-in contract language the signer can paste
- priority: P0 (must-fix) / P1 (should-fix) / P2 (nice-to-have)

Prioritize fixes addressing CRITICAL and HIGH risk clauses first. Be specific - reference clause ids,
durations, dollar amounts, and geographies where applicable.

EXTRACTED CLAUSES:
{clauses_json}

REASONING INSIGHTS:
{reasoning_json}

Return STRICTLY JSON matching the schema."""


async def run(clauses: ClauseList, reasoning: ReasoningList) -> RecommendationList:
    prompt = PROMPT_TEMPLATE.format(
        clauses_json=clauses.model_dump_json(),
        reasoning_json=reasoning.model_dump_json(),
    )
    return await generate_json(
        prompt=prompt,
        response_model=RecommendationList,
        system_instruction=SYSTEM,
        temperature=0.3,
    )
