import Link from "next/link";
import { PHONE } from "@/lib/site";

export function QuoteSuccess() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-paper">
      <div className="max-w-[520px] px-8 py-12 text-center">
        <div className="mb-2 font-display text-[3rem] text-brand">QUOTE REQUESTED</div>
        <p className="mb-8 text-[1.05rem] leading-[1.7] text-slate">
          We received your quote request. Our team will review it and get back to you within 24 hours with pricing and
          availability.
        </p>
        <p className="mb-8 font-code text-[0.75rem] tracking-[0.1em] text-stone">NEED IT FASTER? CALL {PHONE}</p>
        <Link
          href="/"
          className="inline-block bg-brand px-8 py-3.5 font-code text-[0.85rem] font-bold tracking-[0.04em] text-white no-underline"
        >
          BACK HOME
        </Link>
      </div>
    </div>
  );
}
