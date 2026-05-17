import { motion } from "framer-motion";
import { AGENT_PIPELINE } from "../lib/constants";

/**
 * Vertical or horizontal multi-agent visualization.
 * activeIndex: -1 = idle, 0..N = current step, N+1 = done.
 */
export default function AgentPipeline({ activeIndex = -1, orientation = "vertical", compact = false }) {
  const horizontal = orientation === "horizontal";
  return (
    <div
      data-testid="agent-pipeline"
      className={horizontal
        ? "flex items-stretch gap-0 w-full overflow-x-auto thin-scroll"
        : "flex flex-col gap-0 relative"
      }
    >
      {AGENT_PIPELINE.map((agent, idx) => {
        const isActive = idx === activeIndex;
        const isDone = activeIndex > idx;
        return (
          <div
            key={agent.id}
            className={horizontal
              ? "flex-1 min-w-[170px] relative px-3 py-4 border-l border-white/10 first:border-l-0"
              : "relative pl-10 py-4 border-l border-white/10 ml-3"
            }
            data-testid={`agent-step-${agent.id}`}
          >
            {/* Node dot */}
            <div className={horizontal
              ? "absolute -top-[7px] left-3 w-3.5 h-3.5 rounded-full border border-white/30 flex items-center justify-center"
              : "absolute -left-[7px] top-5 w-3.5 h-3.5 rounded-full border border-white/30 flex items-center justify-center bg-[#050505]"
            }>
              <motion.div
                animate={isActive ? { scale: [1, 1.6, 1], opacity: [1, 0.4, 1] } : { scale: 1 }}
                transition={{ duration: 1.4, repeat: isActive ? Infinity : 0 }}
                className={`w-1.5 h-1.5 rounded-full ${
                  isDone ? "bg-emerald-400" : isActive ? "bg-white" : "bg-white/30"
                }`}
              />
            </div>

            <div className="font-mono text-[10px] tracking-[0.2em] text-white/40 uppercase">
              Agent 0{idx + 1}
            </div>
            <div className={`font-display ${compact ? "text-sm" : "text-base"} font-medium text-white mt-0.5`}>
              {agent.name}
            </div>
            {!compact && (
              <div className="text-[12px] text-white/50 mt-1 leading-relaxed">
                {agent.description}
              </div>
            )}

            {isActive && (
              <motion.div
                layoutId="active-glow"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "linear-gradient(90deg, rgba(255,255,255,0.04), transparent 60%)",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
