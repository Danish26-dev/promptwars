import { motion } from "framer-motion";
import RiskBadge from "../../components/RiskBadge";
import { CLAUSE_TYPE_LABEL, RISK_META } from "../../lib/constants";

export default function ClauseIntelligence({ analysis, activeClauseId, onClauseClick }) {
  const sorted = [...analysis.clauses].sort(
    (a, b) => (RISK_META[b.risk_level]?.weight || 0) - (RISK_META[a.risk_level]?.weight || 0)
  );
  return (
    <div className="h-full flex flex-col glass rounded-lg" data-testid="clause-intelligence">
      <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="mono-overline">/ Clause Intelligence</div>
          <div className="text-[12px] text-white/50 mt-0.5">
            {sorted.length} extracted clauses · ranked by severity
          </div>
        </div>
        <span className="font-mono text-[10px] text-white/40 uppercase tracking-widest">AGENT 02</span>
      </header>
      <div className="flex-1 overflow-y-auto thin-scroll px-3 py-3 space-y-2">
        {sorted.map((c, idx) => (
          <motion.button
            key={c.id}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03 }}
            onClick={() => onClauseClick?.(c.id)}
            data-testid={`clause-card-${c.id}`}
            className={`group block w-full text-left border ${
              activeClauseId === c.id
                ? "border-white/40 bg-white/[0.04]"
                : "border-white/10 hover:border-white/25"
            } rounded-md p-3.5 transition-colors`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-white/40 uppercase tracking-widest">
                  {c.id} · {CLAUSE_TYPE_LABEL[c.type] || c.type}
                </span>
              </div>
              <RiskBadge level={c.risk_level} testId={`clause-${c.id}-risk`} />
            </div>
            <div className="font-display text-[15px] text-white">{c.title}</div>
            <div className="mt-1 text-[12.5px] text-white/55 leading-relaxed">{c.summary}</div>
            <div className="mt-2.5 text-[11.5px] text-white/35 font-mono uppercase tracking-widest">
              {c.affected_domain} risk
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
