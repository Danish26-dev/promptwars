import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import TopBar from "../components/TopBar";
import UploadZone from "../components/UploadZone";
import AgentPipeline from "../components/AgentPipeline";
import ContractViewer from "./dashboard/ContractViewer";
import ClauseIntelligence from "./dashboard/ClauseIntelligence";
import RiskAnalysisPanel from "./dashboard/RiskAnalysisPanel";
import { analyzeContract, getContract, listContracts } from "../lib/api";

export default function Dashboard() {
  const { contractId } = useParams();
  const navigate = useNavigate();

  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(-1);
  const [error, setError] = useState("");
  const [activeClauseId, setActiveClauseId] = useState(null);
  const [history, setHistory] = useState([]);

  // Load specific analysis
  useEffect(() => {
    let cancelled = false;
    async function fetchOne() {
      if (!contractId) {
        setAnalysis(null);
        return;
      }
      try {
        const data = await getContract(contractId);
        if (!cancelled) setAnalysis(data);
      } catch (e) {
        if (!cancelled) {
          setError("Could not load this contract analysis.");
        }
      }
    }
    fetchOne();
    return () => { cancelled = true; };
  }, [contractId]);

  // Load history list
  useEffect(() => {
    listContracts().then(setHistory).catch(() => setHistory([]));
  }, [contractId, analysis]);

  // Fake pipeline progress while loading
  useEffect(() => {
    if (!loading) {
      setPipelineStep(-1);
      return;
    }
    let i = 0;
    setPipelineStep(0);
    const t = setInterval(() => {
      i = Math.min(i + 1, 5);
      setPipelineStep(i);
    }, 4500);
    return () => clearInterval(t);
  }, [loading]);

  async function handleUpload(file) {
    setError("");
    setLoading(true);
    try {
      const data = await analyzeContract(file);
      setAnalysis(data);
      navigate(`/dashboard/${data.id}`);
    } catch (e) {
      const msg = e?.message || "Analysis failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative">
      <div className="fixed inset-0 bg-grid bg-grid-fade pointer-events-none opacity-60" />
      <TopBar minimal />

      <div className="relative max-w-[1600px] mx-auto px-4 pt-4 pb-10">
        {/* Header strip */}
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="mono-overline">/ Contract Analysis</div>
            <div className="font-display text-2xl text-white mt-1 truncate max-w-[60vw]" data-testid="dash-doc-title">
              {analysis ? analysis.filename : "No contract loaded"}
              {analysis && (
                <span className="ml-3 text-white/40 text-base font-mono">
                  {analysis.document_type}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <HistoryDropdown items={history} activeId={contractId} />
            )}
            <button
              onClick={() => { setAnalysis(null); navigate("/dashboard"); }}
              data-testid="new-analysis-btn"
              className="text-[12px] font-mono uppercase tracking-widest text-white/60 hover:text-white px-3 h-9 border border-white/15 rounded-md"
            >
              New analysis
            </button>
          </div>
        </div>

        {!analysis && !loading && (
          <div className="mt-10 max-w-2xl mx-auto" data-testid="dash-empty-state">
            <UploadZone onFile={handleUpload} />
            {error && <ErrorBanner message={error} />}
          </div>
        )}

        {loading && (
          <LoadingState step={pipelineStep} />
        )}

        {analysis && !loading && (
          <motion.div
            key={analysis.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-3 h-[calc(100vh-160px)]"
            data-testid="three-panel-grid"
          >
            <section className="lg:col-span-4 min-h-0">
              <ContractViewer
                analysis={analysis}
                activeClauseId={activeClauseId}
                onClauseClick={setActiveClauseId}
              />
            </section>
            <section className="lg:col-span-4 min-h-0">
              <ClauseIntelligence
                analysis={analysis}
                activeClauseId={activeClauseId}
                onClauseClick={setActiveClauseId}
              />
            </section>
            <section className="lg:col-span-4 min-h-0">
              <RiskAnalysisPanel
                analysis={analysis}
                activeClauseId={activeClauseId}
                onClauseClick={setActiveClauseId}
              />
            </section>
          </motion.div>
        )}
      </div>
    </div>
  );
}


function LoadingState({ step }) {
  return (
    <div className="mt-10 max-w-3xl mx-auto" data-testid="dash-loading-state">
      <div className="glass rounded-xl p-8 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-px shimmer" />
        <div className="mono-overline text-white/60 mb-2 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Multi-agent pipeline running
        </div>
        <div className="font-display text-2xl text-white mb-1">Reading your contract</div>
        <div className="text-white/55 text-[14px] mb-6">
          Six agents are extracting clauses, classifying risk, and reasoning about implications.
        </div>
        <AgentPipeline activeIndex={step} orientation="horizontal" compact />
        <div className="mt-6 grid grid-cols-3 gap-3">
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-md border border-white/10 p-4">
      <div className="h-2 w-1/3 shimmer rounded mb-3" />
      <div className="h-2 w-full shimmer rounded mb-2" />
      <div className="h-2 w-5/6 shimmer rounded mb-2" />
      <div className="h-2 w-2/3 shimmer rounded" />
    </div>
  );
}

function ErrorBanner({ message }) {
  const isQuota = message?.startsWith("QUOTA_EXHAUSTED::");
  const isTimeout = message?.startsWith("TIMEOUT::");
  const cleanMsg = message?.replace(/^(QUOTA_EXHAUSTED::|TIMEOUT::)/, "");

  if (isQuota || isTimeout) {
    return (
      <div
        data-testid="quota-error-banner"
        className="mt-5 rounded-md border border-[#FFDD00]/30 bg-[#FFDD00]/[0.04] p-5"
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFDD00" strokeWidth="1.6">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4" />
              <circle cx="12" cy="16" r=".5" fill="#FFDD00" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="font-display text-[15px] text-white mb-1">
              Gemini free-tier quota reached
            </div>
            <div className="text-[13px] text-white/70 leading-relaxed">
              {cleanMsg}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="enable-billing-link"
                className="cta-ring inline-flex items-center gap-1.5 text-[12px] font-medium px-3 h-8 rounded-md bg-white text-black hover:bg-white/90"
              >
                Enable billing on Google AI Studio →
              </a>
              <span className="text-[11px] text-white/40 font-mono uppercase tracking-widest">
                Free tier = 5 req/min · 20/day. Each analysis ≈ 6 calls.
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div
      data-testid="dash-upload-error"
      className="mt-4 rounded-md border border-[#FF8800]/30 bg-[#FF8800]/[0.05] p-4 text-[13px] text-[#FF8800] font-mono"
    >
      {cleanMsg || "Analysis failed."}
    </div>
  );
}

function HistoryDropdown({ items, activeId }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  return (
    <div className="relative">
      <button
        data-testid="history-dropdown-btn"
        onClick={() => setOpen((o) => !o)}
        className="text-[12px] font-mono uppercase tracking-widest text-white/60 hover:text-white px-3 h-9 border border-white/15 rounded-md inline-flex items-center gap-2"
      >
        Recent · {items.length}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute right-0 top-11 w-[340px] glass-strong rounded-md p-2 z-50 max-h-[60vh] overflow-y-auto thin-scroll"
            data-testid="history-dropdown-list"
          >
            {items.map((it) => (
              <button
                key={it.id}
                onClick={() => { navigate(`/dashboard/${it.id}`); setOpen(false); }}
                data-testid={`history-item-${it.id}`}
                className={`w-full text-left px-3 py-2.5 rounded hover:bg-white/5 ${activeId === it.id ? "bg-white/5" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13px] text-white truncate">{it.filename}</div>
                  <span className={`risk-pill risk-${it.overall_level?.toLowerCase()}`}>
                    {it.overall_score}
                  </span>
                </div>
                <div className="text-[11px] text-white/40 font-mono mt-1">{it.document_type}</div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
