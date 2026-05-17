export const RISK_META = {
  CRITICAL: { label: "Critical", className: "risk-critical", color: "#FF3333", weight: 4 },
  HIGH:     { label: "High",     className: "risk-high",     color: "#FF8800", weight: 3 },
  MEDIUM:   { label: "Medium",   className: "risk-medium",   color: "#FFDD00", weight: 2 },
  LOW:      { label: "Low",      className: "risk-low",      color: "#00E676", weight: 1 },
};

export const CLAUSE_TYPE_LABEL = {
  non_compete: "Non-Compete",
  intellectual_property: "Intellectual Property",
  arbitration: "Arbitration",
  liability_limitation: "Liability Limitation",
  cancellation_penalty: "Cancellation Penalty",
  privacy_data: "Privacy & Data",
  auto_renewal: "Auto-Renewal",
  employment_restriction: "Employment Restriction",
  termination: "Termination",
  indemnification: "Indemnification",
  confidentiality: "Confidentiality",
  payment_terms: "Payment Terms",
  governing_law: "Governing Law",
  force_majeure: "Force Majeure",
  other: "Other",
};

export const AGENT_PIPELINE = [
  { id: "planner",     name: "Planner",            description: "Orchestrates workflow & routes tasks" },
  { id: "extract",     name: "Clause Extraction",  description: "Parses & classifies contractual clauses" },
  { id: "risk",        name: "Risk Classification", description: "Assigns severity per clause & domain" },
  { id: "reasoning",   name: "Legal Reasoning",    description: "Explains implications in plain English" },
  { id: "scenario",    name: "Scenario Simulation", description: "Simulates realistic enforcement scenarios" },
  { id: "recommend",   name: "Recommendation",     description: "Proposes safer alternative language" },
  { id: "voice",       name: "Voice Clarification", description: "Optional phone-call explanation via Twilio" },
];

export function formatScore(score) {
  if (typeof score !== "number") return "—";
  return Math.round(score);
}
