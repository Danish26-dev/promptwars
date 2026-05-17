"""Agent 4: Scenario Simulation. Generates realistic enforcement scenarios."""
from services.gemini_client import generate_json
from models import ScenarioList, ClauseList, ReasoningList


SYSTEM = """You are the Scenario Simulation Agent in the Artic multi-agent contract intelligence system.
You generate REALISTIC future enforcement / dispute scenarios that show, in concrete narrative form,
what could happen to the signer under the current contract terms."""


PROMPT_TEMPLATE = """Generate 3-5 realistic future scenarios where clauses in this contract get enforced
or trigger consequences against the signer.

For each scenario:
- title: short, vivid, scenario-style (e.g. 'You Get A Better Job Offer', 'Client Cancels Mid-Project',
  'Your Creative Side-Project Becomes Profitable')
- narrative: 2-4 sentence concrete story written in 2nd person ('You...')
- triggering_clause_ids: list of clause ids that drive the outcome
- likely_outcome: realistic financial / legal / personal consequence
- severity: LOW / MEDIUM / HIGH / CRITICAL

Make each scenario distinct and concrete. Reference specific clause numbers and obligations.

EXTRACTED CLAUSES:
{clauses_json}

REASONING INSIGHTS:
{reasoning_json}

Return STRICTLY JSON matching the schema."""


async def run(clauses: ClauseList, reasoning: ReasoningList) -> ScenarioList:
    prompt = PROMPT_TEMPLATE.format(
        clauses_json=clauses.model_dump_json(),
        reasoning_json=reasoning.model_dump_json(),
    )
    return await generate_json(
        prompt=prompt,
        response_model=ScenarioList,
        system_instruction=SYSTEM,
        temperature=0.6,
    )
