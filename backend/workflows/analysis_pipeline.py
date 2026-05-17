"""Planner / Orchestrator: runs the full multi-agent analysis pipeline."""
from __future__ import annotations
import asyncio
import logging
import uuid
from datetime import datetime, timezone

from agents import (
    clause_extraction,
    risk_classification,
    legal_reasoning,
    scenario_simulation,
    recommendation,
    document_typing,
)
from models import ContractAnalysis

logger = logging.getLogger(__name__)


async def run_full_analysis(filename: str, contract_text: str) -> ContractAnalysis:
    """Planner agent: orchestrates the 6-agent pipeline.

    Pipeline:
      1. Document Typing  (parallel with Clause Extraction)
      2. Clause Extraction
      3. Risk Classification  (depends on clauses)
      4. Legal Reasoning      (depends on clauses)
      5. Scenario Simulation  (depends on clauses + reasoning)
      6. Recommendations      (depends on clauses + reasoning)
    """
    if not contract_text or len(contract_text.strip()) < 50:
        raise ValueError("Contract text is too short to analyze.")

    logger.info("[Planner] starting pipeline for %s (%d chars)", filename, len(contract_text))

    # Step 1+2 in parallel
    doc_type_task = asyncio.create_task(document_typing.run(contract_text))
    clauses_task = asyncio.create_task(clause_extraction.run(contract_text))
    doc_type, clauses = await asyncio.gather(doc_type_task, clauses_task)
    logger.info("[Planner] doc_type=%s, %d clauses", doc_type.document_type, len(clauses.clauses))

    # Step 3+4 in parallel (both depend only on clauses)
    risk_task = asyncio.create_task(risk_classification.run(clauses))
    reasoning_task = asyncio.create_task(legal_reasoning.run(clauses))
    risk, reasoning = await asyncio.gather(risk_task, reasoning_task)
    logger.info("[Planner] overall_score=%d", risk.overall_score)

    # Step 5+6 in parallel (both need clauses + reasoning)
    scenarios_task = asyncio.create_task(scenario_simulation.run(clauses, reasoning))
    recs_task = asyncio.create_task(recommendation.run(clauses, reasoning))
    scenarios, recs = await asyncio.gather(scenarios_task, recs_task)
    logger.info("[Planner] %d scenarios, %d recommendations", len(scenarios.scenarios), len(recs.recommendations))

    return ContractAnalysis(
        id=str(uuid.uuid4()),
        filename=filename,
        document_type=doc_type.document_type,
        raw_text=contract_text,
        clauses=clauses.clauses,
        risk=risk,
        reasoning=reasoning.insights,
        scenarios=scenarios.scenarios,
        recommendations=recs.recommendations,
        created_at=datetime.now(timezone.utc),
    )
