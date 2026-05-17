"""Agent 3: Legal Reasoning. Explains implications in plain English + surfaces hidden risks."""
from services.gemini_client import generate_json
from models import ReasoningList, ClauseList


SYSTEM = """You are the Legal Reasoning Agent in the Artic multi-agent contract intelligence system.
You do NOT simply summarize. You REASON about the real-world implications of each significant clause,
infer hidden or indirect risks, and explain them in plain English a non-lawyer would understand.

Good output style:
\"This clause indirectly limits future employment mobility by restricting work with competitors for 24 months
in any geography where the company has operations - effectively a global non-compete.\"

Bad output style (FORBIDDEN):
\"Keyword detected: non-compete.\"
\"This clause is about non-compete obligations.\""""


PROMPT_TEMPLATE = """For each HIGH or CRITICAL risk clause (and any MEDIUM clause with non-obvious downstream
consequences), produce a reasoning insight:

- clause_id: reference the clause id (e.g. 'c3')
- implication: 2-3 sentences explaining the real-world consequence in plain English
- hidden_risk: a non-obvious downstream risk NOT explicitly stated in the contract
- confidence: low / medium / high

Aim for 4-8 insights total. Be specific, concrete, and signer-focused. Reference timeframes, geographies,
dollar amounts, and counterparty leverage where the clauses provide them.

EXTRACTED CLAUSES (JSON):
{clauses_json}

Return STRICTLY JSON matching the schema."""


async def run(clauses: ClauseList) -> ReasoningList:
    prompt = PROMPT_TEMPLATE.format(clauses_json=clauses.model_dump_json())
    return await generate_json(
        prompt=prompt,
        response_model=ReasoningList,
        system_instruction=SYSTEM,
        temperature=0.4,
    )
