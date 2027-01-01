import type { ReactNode } from "react";

const button =
  "inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 px-4 py-2 font-body text-[0.9rem] font-bold no-underline disabled:cursor-not-allowed disabled:opacity-50";
export const primaryButton = `${button} border border-brand bg-brand text-white hover:bg-[#0000a8]`;
export const plainButton = `${button} border border-[#bdbab2] bg-white text-ink hover:border-ink`;
export const dangerButton = `${button} border border-danger bg-danger text-white hover:bg-[#b91c1c]`;
export const quietDangerButton = `${button} border border-[#bdbab2] bg-white text-[#b91c1c] hover:border-danger`;

export const inputClass =
  "min-h-11 w-full border border-[#bdbab2] bg-white px-3 py-2 font-body text-[1rem] text-ink aria-invalid:border-danger";
export const panelClass = "border border-line bg-white";
export const cellClass = "border-b border-line px-4 py-3 text-left align-middle max-md:px-2.5";
export const headCellClass = `${cellClass} text-[0.75rem] font-bold tracking-[0.06em] text-slate uppercase`;

export function PageTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-[2.25rem] leading-none font-normal text-ink">{children}</h1>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Banner({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 bg-white px-4 py-3 text-[0.95rem] text-ink ${tone === "error" ? "border-danger" : "border-success"}`}
    >
      {children}
    </div>
  );
}

export function Thumbnail({ url, size = 56 }: { url: string | null; size?: number }) {
  return url ? (
    <img src={url} alt="" loading="lazy" width={size} height={size} className="block bg-mist object-cover" />
  ) : (
    <span
      className="grid place-items-center bg-mist text-center text-[0.65rem] leading-tight text-slate"
      style={{ width: size, height: size }}
    >
      No photo
    </span>
  );
}

/** The yard is in New York, wherever the server is. */
export const formatTime = (date: Date) =>
  date.toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
