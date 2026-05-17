"""Pydantic models for Artic contract intelligence."""
from typing import List, Literal, Optional
from datetime import datetime, timezone
from pydantic import BaseModel, Field, ConfigDict
import uuid


RiskLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
ClauseType = Literal[
    "non_compete",
    "intellectual_property",
    "arbitration",
    "liability_limitation",
    "cancellation_penalty",
    "privacy_data",
    "auto_renewal",
    "employment_restriction",
    "termination",
    "indemnification",
    "confidentiality",
    "payment_terms",
    "governing_law",
    "force_majeure",
    "other",
]


class ExtractedClause(BaseModel):
    id: str = Field(description="Stable identifier like c1, c2, c3 for cross-referencing.")
    type: ClauseType = Field(description="Normalized clause type.")
    title: str = Field(description="A short human-friendly clause title (3-6 words).")
    excerpt: str = Field(description="Verbatim quoted clause text (max ~600 chars).")
    summary: str = Field(description="One-sentence plain-English description.")
    risk_level: RiskLevel = Field(description="Severity for the signer.")
    affected_domain: Literal[
        "Financial", "Employment", "Privacy", "Legal", "IP", "Operational"
    ] = Field(description="Primary domain this risk affects.")


class ClauseList(BaseModel):
    clauses: List[ExtractedClause]


class RiskBreakdown(BaseModel):
    financial_risk: RiskLevel
    employment_risk: RiskLevel
    privacy_risk: RiskLevel
    legal_risk: RiskLevel
    ip_risk: RiskLevel
    operational_risk: RiskLevel
    overall_score: int = Field(description="Aggregate risk score from 0 (safe) to 100 (catastrophic).", ge=0, le=100)
    overall_level: RiskLevel
    headline: str = Field(description="One-line takeaway about the contract's risk posture.")


class ReasoningInsight(BaseModel):
    clause_id: str = Field(description="Reference to ExtractedClause.id")
    implication: str = Field(description="Plain-English explanation of the real-world implication.")
    hidden_risk: str = Field(description="A non-obvious downstream consequence not stated in the contract.")
    confidence: Literal["low", "medium", "high"]


class ReasoningList(BaseModel):
    insights: List[ReasoningInsight]


class Scenario(BaseModel):
    title: str = Field(description="Short scenario name e.g. 'You Want To Join A Competitor'.")
    narrative: str = Field(description="Realistic 2-4 sentence enforcement scenario.")
    triggering_clause_ids: List[str]
    likely_outcome: str = Field(description="What probably happens to the signer.")
    severity: RiskLevel


class ScenarioList(BaseModel):
    scenarios: List[Scenario]


class Recommendation(BaseModel):
    clause_id: Optional[str] = None
    issue: str = Field(description="Short statement of what's problematic.")
    suggestion: str = Field(description="Concrete negotiation ask in plain English.")
    safer_alternative_language: str = Field(description="Drop-in safer redline language (1-3 sentences).")
    priority: Literal["P0", "P1", "P2"]


class RecommendationList(BaseModel):
    recommendations: List[Recommendation]


class ContractAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    document_type: str = Field(description="Best-guess document type, e.g. 'Employment Agreement'.")
    raw_text: str
    clauses: List[ExtractedClause]
    risk: RiskBreakdown
    reasoning: List[ReasoningInsight]
    scenarios: List[Scenario]
    recommendations: List[Recommendation]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ContractSummary(BaseModel):
    id: str
    filename: str
    document_type: str
    overall_score: int
    overall_level: RiskLevel
    created_at: datetime


class VoiceCallRequest(BaseModel):
    contract_id: str
    phone_number: str = Field(description="Destination phone in E.164 format, e.g. +14155551234")


class VoiceCallResponse(BaseModel):
    call_sid: str
    status: str
    to: str
