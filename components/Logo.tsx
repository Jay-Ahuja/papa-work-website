import { SITE_NAME } from "@/lib/site";

export function Logo({ size, className = "" }: { size: number; className?: string }) {
  return <img src="/logo-web.png" alt={SITE_NAME} width={size} height={size} className={`object-contain ${className}`} />;
}
