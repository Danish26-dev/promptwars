import { Link, useLocation } from "react-router-dom";
import Logo from "./Logo";

export default function TopBar({ minimal = false }) {
  const loc = useLocation();
  const onDash = loc.pathname.startsWith("/dashboard");
  return (
    <header
      data-testid="top-bar"
      className="sticky top-0 z-50 glass border-b border-white/10"
    >
      <div className="max-w-[1400px] mx-auto px-6 h-14 flex items-center justify-between">
        <Logo />
        <nav className="hidden md:flex items-center gap-7 text-[13px] text-white/60">
          <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
          <a href="#agents" className="hover:text-white transition-colors">Agents</a>
          <a href="#features" className="hover:text-white transition-colors">Capabilities</a>
        </nav>
        <div className="flex items-center gap-3">
          {!onDash && (
            <Link
              to="/dashboard"
              data-testid="topbar-dashboard-link"
              className="text-[13px] text-white/70 hover:text-white transition-colors"
            >
              Dashboard
            </Link>
          )}
          {!minimal && (
            <Link
              to="/dashboard"
              data-testid="topbar-launch-btn"
              className="cta-ring inline-flex items-center gap-2 bg-white text-black text-[13px] font-medium px-4 h-9 rounded-md hover:bg-white/90 transition-colors"
            >
              Launch app →
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
