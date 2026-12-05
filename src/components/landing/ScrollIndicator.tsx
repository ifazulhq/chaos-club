import { ChevronDown } from "lucide-react";

export function ScrollIndicator() {
  return (
    <a
      href="#games"
      className="scroll-indicator group hidden sm:flex"
      aria-label="Scroll to explore the games"
    >
      <span className="scroll-indicator-text">Scroll to explore</span>
      <span className="scroll-indicator-track" aria-hidden="true">
        <span className="scroll-indicator-dot" />
      </span>
      <ChevronDown
        aria-hidden="true"
        className="size-3.5 transition-transform duration-300 group-hover:translate-y-0.5"
      />
    </a>
  );
}
