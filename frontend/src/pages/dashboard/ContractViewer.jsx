import { useMemo, useRef, useEffect } from "react";
import { RISK_META } from "../../lib/constants";

/**
 * Left panel — Document viewer with clause-highlighted text.
 * Highlights are added by scanning raw_text for each clause excerpt.
 */
export default function ContractViewer({ analysis, activeClauseId, onClauseClick }) {
  const containerRef = useRef(null);

  const segments = useMemo(() => buildSegments(analysis.raw_text, analysis.clauses), [analysis]);

  useEffect(() => {
    if (!activeClauseId || !containerRef.current) return;
    const el = containerRef.current.querySelector(`[data-clause-id="${activeClauseId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeClauseId]);

  return (
    <div className="h-full flex flex-col glass rounded-lg" data-testid="contract-viewer">
      <header className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="mono-overline">/ Document Viewer</div>
          <div className="text-[12px] text-white/50 mt-0.5">{analysis.clauses.length} clauses highlighted</div>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase text-white/40">
          <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{background:"#FF3333"}}/>Crit</span>
          <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{background:"#FF8800"}}/>High</span>
          <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{background:"#FFDD00"}}/>Med</span>
          <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{background:"#00E676"}}/>Low</span>
        </div>
      </header>
      <div ref={containerRef} className="flex-1 overflow-y-auto thin-scroll px-5 py-4 text-[13.5px] leading-[1.75] text-white/85 whitespace-pre-wrap font-sans">
        {segments.map((seg, idx) =>
          seg.clause ? (
            <mark
              key={idx}
              data-clause-id={seg.clause.id}
              data-risk={seg.clause.risk_level}
              className={`clause-mark ${seg.clause.id === activeClauseId ? "is-active" : ""}`}
              onClick={() => onClauseClick?.(seg.clause.id)}
              role="button"
              data-testid={`viewer-clause-${seg.clause.id}`}
              title={`${RISK_META[seg.clause.risk_level]?.label} risk · ${seg.clause.title}`}
              style={{ cursor: "pointer" }}
            >
              {seg.text}
            </mark>
          ) : (
            <span key={idx}>{seg.text}</span>
          )
        )}
      </div>
    </div>
  );
}

/**
 * Build text segments by finding each clause excerpt in raw_text (case insensitive).
 * Falls back to a synthetic list if no excerpt is found.
 */
function buildSegments(rawText, clauses) {
  if (!rawText) {
    return [{ text: "(No document text available)" }];
  }
  // Find each clause excerpt occurrence
  const matches = [];
  for (const c of clauses) {
    const excerpt = (c.excerpt || "").trim();
    if (excerpt.length < 8) continue;
    // Use first 60 chars to locate (whole excerpt may include slight whitespace differences)
    const probe = excerpt.slice(0, Math.min(80, excerpt.length));
    const idx = rawText.toLowerCase().indexOf(probe.toLowerCase());
    if (idx >= 0) {
      matches.push({ start: idx, end: idx + excerpt.length, clause: c });
    }
  }
  matches.sort((a, b) => a.start - b.start);
  // Resolve overlaps
  const cleaned = [];
  for (const m of matches) {
    if (cleaned.length && m.start < cleaned[cleaned.length - 1].end) continue;
    cleaned.push(m);
  }

  if (cleaned.length === 0) {
    // Fallback: prepend a synthetic banner then raw text
    return [
      { text: rawText.slice(0, 25000) },
    ];
  }

  const segs = [];
  let cursor = 0;
  for (const m of cleaned) {
    if (m.start > cursor) segs.push({ text: rawText.slice(cursor, m.start) });
    segs.push({ text: rawText.slice(m.start, m.end), clause: m.clause });
    cursor = m.end;
  }
  if (cursor < rawText.length) segs.push({ text: rawText.slice(cursor) });
  return segs;
}
