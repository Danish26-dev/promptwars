import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import TopBar from "../components/TopBar";
import UploadZone from "../components/UploadZone";
import AgentPipeline from "../components/AgentPipeline";
import { analyzeContract } from "../lib/api";
import { useState } from "react";

const HERO_3D = "https://static.prod-images.emergentagent.com/jobs/73d0025c-298e-435e-85df-75582262942d/images/26505a2212672e498c70bbcf8afdd2e876669a460ca7f27e34eef4e3482e34ae.png";

const FEATURES = [
  {
    tag: "01",
    title: "Clause-level intelligence",
    body: "Surface non-competes, IP grabs, arbitration traps, and auto-renewals — quoted verbatim and categorized.",
  },
  {
    tag: "02",
    title: "Multi-domain risk score",
    body: "Calibrated risk across Financial, Employment, Privacy, Legal, IP and Operational domains.",
  },
  {
    tag: "03",
    title: "Scenario simulation",
    body: "Concrete narratives of what could happen to you — written in second person, grounded in clause IDs.",
  },
  {
    tag: "04",
    title: "Negotiation copilot",
    body: "Drop-in safer alternative language you can paste straight into a counter-offer.",
  },
  {
    tag: "05",
    title: "Voice clarification",
    body: "Have Artic call your phone and read out the risks. Twilio-powered.",
  },
  {
    tag: "06",
    title: "Plain-English reasoning",
    body: "No keyword theater — Artic infers downstream implications & hidden risks.",
  },
];

const DOC_TYPES = [
  "Employment Agreement",
  "Freelance Contract",
  "Vendor Agreement",
  "Subscription Terms",
  "Privacy Policy",
  "Rental Agreement",
  "Platform ToS",
  "NDA / MSA",
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (file) => {
    setError("");
    setUploading(true);
    try {
      const data = await analyzeContract(file);
      navigate(`/dashboard/${data.id}`);
    } catch (e) {
      const msg = e?.message || "Analysis failed";
      setError(msg);
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen relative">
      {/* Backdrop grid */}
      <div className="fixed inset-0 bg-grid bg-grid-fade pointer-events-none" />
      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(circle at 20% 0%, rgba(255,255,255,0.04), transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.03), transparent 50%)"
      }} />

      <TopBar />

      {/* HERO */}
      <section className="relative">
        <div className="max-w-[1400px] mx-auto px-6 pt-16 pb-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 relative">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mono-overline mb-6"
            >
              <span className="inline-flex items-center gap-2 px-2.5 h-6 border border-white/15 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Multi-Agent Contract Intelligence
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05 }}
              className="font-display font-light text-[clamp(2.6rem,6vw,5rem)] leading-[1.02] tracking-tight"
            >
              Understand what you're <em className="not-italic font-black bg-clip-text text-transparent" style={{
                backgroundImage: "linear-gradient(120deg, #FF8800 0%, #FFDD00 40%, #FAFAFA 100%)"
              }}>signing</em>
              <br />
              before it signs your future <span className="text-white/40">away.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="mt-6 text-[15px] md:text-base text-white/60 max-w-xl leading-relaxed"
            >
              Artic deploys six specialized AI agents that read contracts the way an experienced lawyer would —
              spotting exploitative language, simulating real-world consequences, and writing the redline you'd
              wish you'd sent.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.6 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <a
                href="#upload"
                data-testid="hero-cta-analyze"
                className="cta-ring bg-white text-black px-5 h-11 inline-flex items-center gap-2 rounded-md font-medium hover:bg-white/90 transition-colors"
              >
                Analyze a contract
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
              </a>
              <a
                href="#how-it-works"
                className="text-white/70 hover:text-white text-[14px] inline-flex items-center gap-2"
              >
                How the agents reason
                <span className="opacity-50">↓</span>
              </a>
            </motion.div>

            {/* Doc type chips */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="mt-10"
            >
              <div className="mono-overline mb-3">Built for</div>
              <div className="flex flex-wrap gap-2">
                {DOC_TYPES.map((d) => (
                  <span key={d} data-testid={`doctype-${d.toLowerCase().replace(/\s+/g, '-')}`} className="text-[12px] text-white/70 px-2.5 h-7 inline-flex items-center border border-white/10 rounded-full font-mono">
                    {d}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>

          {/* HERO 3D */}
          <div className="lg:col-span-5 relative">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9 }}
              className="relative aspect-square max-w-md mx-auto"
            >
              <div className="absolute inset-0 rounded-full" style={{
                background: "radial-gradient(circle at 50% 50%, rgba(255,136,0,0.25), transparent 65%)",
                filter: "blur(40px)"
              }} />
              <motion.img
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                src={HERO_3D}
                alt="3D prism representing AI contract analysis"
                className="relative w-full h-full object-contain"
                data-testid="hero-3d-prism"
              />
              {/* Floating mini risk badge */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 }}
                className="absolute top-8 -right-2 glass-strong rounded-md px-3 py-2.5 hidden md:block"
              >
                <div className="mono-overline text-[9px] mb-1">Overall risk</div>
                <div className="flex items-center gap-2">
                  <span className="risk-pill risk-high"><span className="risk-dot" />High</span>
                  <span className="font-mono text-white text-sm">82/100</span>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.85 }}
                className="absolute bottom-10 -left-2 glass-strong rounded-md px-3 py-2.5 hidden md:block max-w-[220px]"
              >
                <div className="mono-overline text-[9px] mb-1 text-white/60">Clause detected</div>
                <div className="text-[12px] text-white leading-snug">
                  24-month non-compete restricting work with any competitor globally.
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — Pipeline */}
      <section id="how-it-works" className="relative border-t border-white/5">
        <div className="max-w-[1400px] mx-auto px-6 py-20">
          <div className="grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4">
              <div className="mono-overline mb-4">/ Multi-Agent Workflow</div>
              <h2 className="font-display font-light text-4xl md:text-5xl tracking-tight leading-[1.05]">
                Six agents.<br />
                <span className="text-white/50">One verdict.</span>
              </h2>
              <p className="mt-5 text-white/60 text-[14px] leading-relaxed max-w-sm">
                Each agent is a specialist. They pass structured JSON between each other under a Planner —
                no chat, no hallucinated paragraphs, just rigorous step-by-step legal reasoning.
              </p>
            </div>
            <div id="agents" className="lg:col-span-8 glass rounded-xl p-6">
              <AgentPipeline activeIndex={-1} orientation="vertical" />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES BENTO */}
      <section id="features" className="relative border-t border-white/5">
        <div className="max-w-[1400px] mx-auto px-6 py-20">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="mono-overline mb-3">/ Capabilities</div>
              <h2 className="font-display font-light text-4xl md:text-5xl tracking-tight">
                What Artic actually does
              </h2>
            </div>
            <div className="hidden md:block text-white/50 text-[13px] max-w-xs text-right">
              Not a chatbot. Not a summarizer. A reasoning system.
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.tag}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                className="group relative border border-white/10 hover:border-white/30 p-6 transition-colors rounded-lg"
                style={{ background: "rgba(255,255,255,0.015)" }}
                data-testid={`feature-card-${f.tag}`}
              >
                <div className="font-mono text-[11px] text-white/40 tracking-widest">{f.tag}</div>
                <div className="mt-3 font-display text-xl text-white">{f.title}</div>
                <div className="mt-2 text-[13.5px] text-white/60 leading-relaxed">{f.body}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* RISK OUTPUT SAMPLE */}
      <section className="relative border-t border-white/5">
        <div className="max-w-[1400px] mx-auto px-6 py-20 grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <div className="mono-overline mb-3">/ Sample Output</div>
            <h2 className="font-display font-light text-4xl tracking-tight leading-[1.1]">
              No more guessing.<br />
              <span className="text-white/50">Just signal.</span>
            </h2>
            <p className="mt-5 text-white/60 text-[14px] leading-relaxed">
              Every clause is quoted, classified, scored, and explained. Hover the score to see what each
              domain risk means for you, personally.
            </p>
          </div>
          <div className="lg:col-span-7">
            <div className="glass rounded-xl p-6 font-mono text-[13px] leading-relaxed">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <div className="text-white/50 text-[11px] tracking-widest">ARTIC.ANALYSIS · sample.pdf</div>
                <span className="risk-pill risk-high"><span className="risk-dot" />HIGH</span>
              </div>
              <div className="space-y-3 text-white/80">
                <div><span className="text-white/40">Overall Risk Score:</span> <span className="text-white">82/100</span></div>
                <div><span className="text-white/40">Financial Risk:</span> <span className="text-[#FF8800]">HIGH</span></div>
                <div><span className="text-white/40">Employment Risk:</span> <span className="text-[#FF3333]">CRITICAL</span></div>
                <div><span className="text-white/40">Privacy Risk:</span> <span className="text-[#FFDD00]">MEDIUM</span></div>
                <div className="pt-3 mt-3 border-t border-white/10">
                  <div className="text-white/40 mb-1">Implication:</div>
                  <div className="text-white/85 font-sans">
                    "This agreement may restrict future freelance opportunities for 24 months in any jurisdiction
                    where the company has clients — effectively a global non-compete."
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-white/10">
                  <div className="text-white/40 mb-1">Recommendation (P0):</div>
                  <div className="text-white/85 font-sans">
                    Reduce non-compete duration from 24 months to 6 months, and limit scope to direct competitors
                    in the same geographic market.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* UPLOAD CTA */}
      <section id="upload" className="relative border-t border-white/5">
        <div className="max-w-[1100px] mx-auto px-6 py-24 text-center">
          <div className="mono-overline mb-3">/ Begin</div>
          <h2 className="font-display font-light text-4xl md:text-5xl tracking-tight">
            Run your contract through the system.
          </h2>
          <p className="mt-4 text-white/60 max-w-xl mx-auto">
            Upload an employment, freelance, vendor, subscription, privacy or rental agreement — typically takes
            20–40 seconds end-to-end.
          </p>

          <div className="mt-10 max-w-2xl mx-auto">
            <UploadZone onFile={handleUpload} disabled={uploading} />
            {uploading && (
              <div className="mt-6 glass rounded-lg p-5 text-left" data-testid="hero-uploading-state">
                <div className="mono-overline text-white/60 mb-2">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-2" />
                  Pipeline running
                </div>
                <div className="text-white/80 text-[14px] mb-4">
                  Routing through six specialized agents. This usually takes 20–40 seconds.
                </div>
                <AgentPipeline activeIndex={2} orientation="horizontal" compact />
              </div>
            )}
            {error && (
              <div data-testid="upload-error" className="mt-4">
                {error.startsWith("QUOTA_EXHAUSTED::") || error.startsWith("TIMEOUT::") ? (
                  <div className="rounded-md border border-[#FFDD00]/30 bg-[#FFDD00]/[0.04] p-5 text-left">
                    <div className="font-display text-[15px] text-white mb-1">
                      Gemini free-tier quota reached
                    </div>
                    <div className="text-[13px] text-white/70 leading-relaxed">
                      {error.replace(/^(QUOTA_EXHAUSTED::|TIMEOUT::)/, "")}
                    </div>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium px-3 h-8 rounded-md bg-white text-black hover:bg-white/90"
                    >
                      Enable billing on Google AI Studio →
                    </a>
                  </div>
                ) : (
                  <div className="text-[13px] text-[#FF8800] font-mono">{error}</div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/5 mt-10">
        <div className="max-w-[1400px] mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-white/40 text-[12px]">
            Artic · Multi-Agent Contract Intelligence — not a substitute for licensed legal counsel.
          </div>
          <div className="text-white/40 text-[11px] font-mono tracking-widest uppercase">
            v1.0 · Gemini 2.5 Flash · Twilio Voice
          </div>
        </div>
      </footer>
    </div>
  );
}
