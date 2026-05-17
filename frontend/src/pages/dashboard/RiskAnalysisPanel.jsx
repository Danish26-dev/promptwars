import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import RiskBadge from "../../components/RiskBadge";
import { RISK_META } from "../../lib/constants";
import { startVoiceCall } from "../../lib/api";

const TABS = [
  { id: "summary", label: "Risk" },
  { id: "reasoning", label: "Reasoning" },
  { id: "scenarios", label: "Scenarios" },
  { id: "recommendations", label: "Recommendations" },
];

export default function RiskAnalysisPanel({ analysis, activeClauseId, onClauseClick }) {
  const [tab, setTab] = useState("summary");
  const [callOpen, setCallOpen] = useState(false);
  return (
    <div className="h-full flex flex-col glass rounded-lg" data-testid="risk-analysis-panel">
      <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="mono-overline">/ Risk Analysis</div>
          <div className="text-[12px] text-white/50 mt-0.5">Reasoning · Scenarios · Negotiation</div>
        </div>
        <button
          data-testid="voice-call-trigger"
          onClick={() => setCallOpen(true)}
          className="cta-ring inline-flex items-center gap-2 bg-white text-black text-[12px] font-medium px-3 h-8 rounded-md hover:bg-white/90 relative"
        >
          <span className="absolute inline-flex h-full w-full rounded-md opacity-30 animate-pulse-ring pointer-events-none bg-white" />
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z"/></svg>
          Explain via Call
        </button>
      </header>

      {/* Tabs */}
      <div className="border-b border-white/10 px-4 flex gap-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            data-testid={`risk-tab-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`relative py-2.5 text-[12.5px] tracking-wide ${
              tab === t.id ? "text-white" : "text-white/45 hover:text-white/80"
            }`}
          >
            {t.label}
            {tab === t.id && (
              <motion.div layoutId="tab-underline" className="absolute left-0 right-0 -bottom-px h-px bg-white" />
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-4">
        {tab === "summary" && <SummaryView analysis={analysis} />}
        {tab === "reasoning" && <ReasoningView analysis={analysis} activeClauseId={activeClauseId} onClauseClick={onClauseClick} />}
        {tab === "scenarios" && <ScenariosView analysis={analysis} onClauseClick={onClauseClick} />}
        {tab === "recommendations" && <RecommendationsView analysis={analysis} onClauseClick={onClauseClick} />}
      </div>

      <AnimatePresence>
        {callOpen && <VoiceCallModal analysis={analysis} onClose={() => setCallOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

function SummaryView({ analysis }) {
  const r = analysis.risk;
  const domains = [
    ["Financial",   r.financial_risk],
    ["Employment",  r.employment_risk],
    ["Privacy",     r.privacy_risk],
    ["Legal",       r.legal_risk],
    ["IP",          r.ip_risk],
    ["Operational", r.operational_risk],
  ];
  return (
    <div className="space-y-5">
      {/* Score dial */}
      <div className="flex items-center gap-5">
        <RiskScoreDial score={r.overall_score} level={r.overall_level} />
        <div className="flex-1">
          <div className="mono-overline mb-1">/ Overall Risk</div>
          <div className="flex items-center gap-2 mb-2">
            <RiskBadge level={r.overall_level} testId="overall-risk-badge" />
            <span className="font-mono text-white text-sm" data-testid="overall-risk-score">{r.overall_score}/100</span>
          </div>
          <div className="text-[13.5px] text-white/75 leading-relaxed">{r.headline}</div>
        </div>
      </div>

      {/* Heatmap */}
      <div>
        <div className="mono-overline mb-2.5">/ Risk Heatmap</div>
        <div className="grid grid-cols-2 gap-2">
          {domains.map(([label, lvl]) => {
            const meta = RISK_META[lvl] || RISK_META.LOW;
            return (
              <div
                key={label}
                data-testid={`heatmap-${label.toLowerCase()}`}
                className="rounded-md border border-white/10 px-3 py-2.5"
                style={{ background: `linear-gradient(90deg, ${meta.color}18 0%, transparent 80%)` }}
              >
                <div className="flex items-center justify-between">
                  <div className="text-[12px] text-white/75">{label}</div>
                  <RiskBadge level={lvl} />
                </div>
                <div className="mt-2 h-1 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full"
                    style={{ width: `${meta.weight * 25}%`, background: meta.color, boxShadow: `0 0 8px ${meta.color}` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Clauses" value={analysis.clauses.length} />
        <Stat label="Critical/High" value={analysis.clauses.filter(c => ["CRITICAL","HIGH"].includes(c.risk_level)).length} />
        <Stat label="P0 fixes" value={analysis.recommendations.filter(r => r.priority === "P0").length} />
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-md border border-white/10 px-3 py-2.5">
      <div className="mono-overline text-[9px] mb-1">{label}</div>
      <div className="font-display text-2xl text-white">{value}</div>
    </div>
  );
}

function RiskScoreDial({ score, level }) {
  const meta = RISK_META[level] || RISK_META.LOW;
  const pct = Math.min(100, Math.max(0, score));
  const C = 100; // svg circumference base
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  const dash = (pct / 100) * circ;
  return (
    <div className="relative w-[110px] h-[110px] shrink-0" data-testid="risk-score-dial">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth="6" fill="none" />
        <motion.circle
          cx="50" cy="50" r={radius}
          stroke={meta.color}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ - dash}`}
          initial={{ strokeDasharray: `0 ${circ}` }}
          animate={{ strokeDasharray: `${dash} ${circ - dash}` }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 6px ${meta.color}99)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-display font-light text-3xl text-white leading-none">{score}</div>
        <div className="mono-overline text-[9px] mt-1" style={{ color: meta.color }}>{meta.label}</div>
      </div>
    </div>
  );
}

function ReasoningView({ analysis, activeClauseId, onClauseClick }) {
  const items = analysis.reasoning || [];
  if (!items.length) return <Empty label="No reasoning insights produced." />;
  return (
    <div className="space-y-3">
      {items.map((r, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className={`rounded-md border ${activeClauseId === r.clause_id ? "border-white/40 bg-white/[0.04]" : "border-white/10"} p-3.5`}
          data-testid={`reasoning-${i}`}
        >
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => onClauseClick?.(r.clause_id)}
              className="font-mono text-[10px] text-white/50 hover:text-white uppercase tracking-widest"
            >
              ↳ Clause {r.clause_id}
            </button>
            <span className="font-mono text-[10px] uppercase tracking-widest text-white/40">{r.confidence} confidence</span>
          </div>
          <div className="text-[13.5px] text-white/90 leading-relaxed">{r.implication}</div>
          <div className="mt-3 pl-3 border-l border-white/15">
            <div className="mono-overline mb-1 text-[#FF8800]">/ Hidden Risk</div>
            <div className="text-[12.5px] text-white/70 leading-relaxed">{r.hidden_risk}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function ScenariosView({ analysis, onClauseClick }) {
  const items = analysis.scenarios || [];
  if (!items.length) return <Empty label="No scenarios generated." />;
  return (
    <div className="space-y-3">
      {items.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          data-testid={`scenario-${i}`}
          className="rounded-md border border-white/10 p-3.5"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="font-display text-[15px] text-white">{s.title}</div>
            <RiskBadge level={s.severity} />
          </div>
          <div className="text-[13.5px] text-white/80 leading-relaxed">{s.narrative}</div>
          <div className="mt-3 pl-3 border-l border-white/15">
            <div className="mono-overline mb-1">/ Likely Outcome</div>
            <div className="text-[12.5px] text-white/70 leading-relaxed">{s.likely_outcome}</div>
          </div>
          {s.triggering_clause_ids?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.triggering_clause_ids.map((cid) => (
                <button
                  key={cid}
                  onClick={() => onClauseClick?.(cid)}
                  className="font-mono text-[10px] uppercase tracking-widest text-white/60 hover:text-white border border-white/15 hover:border-white/40 rounded px-2 py-0.5"
                >
                  ↳ {cid}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}

function RecommendationsView({ analysis, onClauseClick }) {
  const items = [...(analysis.recommendations || [])].sort(
    (a, b) => a.priority.localeCompare(b.priority)
  );
  if (!items.length) return <Empty label="No recommendations generated." />;
  return (
    <div className="space-y-3">
      {items.map((r, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          data-testid={`recommendation-${i}`}
          className="rounded-md border border-white/10 p-3.5"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className={`font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 rounded border ${
              r.priority === "P0" ? "border-[#FF3333]/60 text-[#FF3333] bg-[#FF3333]/8"
              : r.priority === "P1" ? "border-[#FF8800]/60 text-[#FF8800] bg-[#FF8800]/8"
              : "border-white/20 text-white/60"
            }`}>{r.priority}</span>
            {r.clause_id && (
              <button onClick={() => onClauseClick?.(r.clause_id)} className="font-mono text-[10px] text-white/50 hover:text-white uppercase tracking-widest">
                ↳ Clause {r.clause_id}
              </button>
            )}
          </div>
          <div className="font-display text-[14.5px] text-white mb-1">{r.issue}</div>
          <div className="text-[13px] text-white/80 leading-relaxed">{r.suggestion}</div>
          <div className="mt-3 rounded bg-white/[0.04] border border-white/10 px-3 py-2.5">
            <div className="mono-overline mb-1 text-emerald-400">/ Drop-in safer language</div>
            <div className="text-[12.5px] text-white/85 leading-relaxed font-sans italic">
              "{r.safer_alternative_language}"
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function Empty({ label }) {
  return <div className="text-white/40 text-[13px] py-8 text-center font-mono">{label}</div>;
}

function VoiceCallModal({ analysis, onClose }) {
  const [phone, setPhone] = useState("+1");
  const [calling, setCalling] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function place() {
    setError("");
    if (!/^\+\d{8,15}$/.test(phone)) {
      setError("Enter a valid E.164 phone number (e.g. +14155551234)");
      return;
    }
    setCalling(true);
    try {
      const r = await startVoiceCall(analysis.id, phone);
      setResult(r);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || "Call failed");
    } finally {
      setCalling(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      data-testid="voice-call-modal"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-xl p-6 w-full max-w-md"
      >
        <div className="mono-overline mb-2">/ Voice Clarification Agent</div>
        <div className="font-display text-2xl text-white mb-1">Explain via Call</div>
        <div className="text-white/55 text-[13px] mb-5">
          Artic will phone you and verbally walk through the top risks and our P0 negotiation recommendations.
        </div>

        {!result && (
          <>
            <label className="mono-overline block mb-1.5">Your phone (E.164)</label>
            <input
              data-testid="voice-call-phone-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+14155551234"
              className="w-full bg-black/40 border border-white/15 rounded-md px-3 h-10 text-white font-mono text-sm focus:outline-none focus:border-white/40"
            />
            {error && <div className="mt-2 text-[12px] text-[#FF8800] font-mono">{error}</div>}
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={onClose}
                data-testid="voice-call-cancel-btn"
                className="text-white/60 hover:text-white text-[13px] px-3 h-9 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={place}
                disabled={calling}
                data-testid="voice-call-place-btn"
                className="cta-ring bg-white text-black text-[13px] font-medium px-4 h-9 rounded-md hover:bg-white/90 inline-flex items-center gap-2 disabled:opacity-50"
              >
                {calling ? "Placing call…" : "Call me now"}
              </button>
            </div>
          </>
        )}

        {result && (
          <div data-testid="voice-call-success" className="text-center py-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-400/10 border border-emerald-400/50 flex items-center justify-center mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00E676" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg>
            </div>
            <div className="font-display text-lg text-white">Call dispatched</div>
            <div className="text-[13px] text-white/55 mt-1">Calling {result.to}…</div>
            <div className="mt-3 font-mono text-[10px] text-white/40 uppercase tracking-widest">SID: {result.call_sid}</div>
            <button onClick={onClose} data-testid="voice-call-close-btn" className="mt-5 text-[13px] text-white/70 hover:text-white">Close</button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
