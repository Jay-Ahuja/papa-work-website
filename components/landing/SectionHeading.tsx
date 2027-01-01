import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  children,
  className = "text-ink",
}: {
  eyebrow: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <>
      <span className="font-display text-[0.8rem] font-normal tracking-[0.18em] text-accent uppercase">{eyebrow}</span>
      <h2
        className={`mt-1 font-display text-[length:clamp(2rem,4vw,2.75rem)] leading-none font-normal tracking-[0.01em] ${className}`}
      >
        {children}
      </h2>
    </>
  );
}

export const Accent = ({ children }: { children: ReactNode }) => <span className="text-accent">{children}</span>;
