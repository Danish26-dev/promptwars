import { Link } from "react-router-dom";

export default function Logo({ size = "sm" }) {
  const dim = size === "lg" ? "h-9 w-9" : "h-7 w-7";
  const text = size === "lg" ? "text-2xl" : "text-lg";
  return (
    <Link to="/" data-testid="artic-logo" className="inline-flex items-center gap-2 group">
      <div className={`${dim} relative`}>
        <div className="absolute inset-0 rounded-md bg-white" />
        <div className="absolute inset-[3px] rounded-[3px] bg-black flex items-center justify-center">
          <span className="font-display font-black text-white text-[11px] tracking-tight">A</span>
        </div>
      </div>
      <span className={`font-display font-light ${text} tracking-tight text-white`}>
        artic<span className="text-white/40">.</span>
      </span>
    </Link>
  );
}
