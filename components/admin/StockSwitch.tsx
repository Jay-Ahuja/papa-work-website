"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setInStockAction } from "@/app/admin/actions";
import { attempt } from "./attempt";

export function StockSwitch({ id, name, inStock }: { id: number; name: string; inStock: boolean }) {
  const [shown, setShown] = useOptimistic(inStock);
  const [, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        aria-label={`${name} is in stock`}
        onClick={() =>
          startTransition(async () => {
            setShown(!shown);
            const result = await attempt(() => setInStockAction(id, !shown));
            setError(result.error ?? "");
          })
        }
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 border-none bg-transparent p-0 font-body text-[0.85rem] font-semibold whitespace-nowrap text-ink"
      >
        <span
          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-150 ${shown ? "bg-success" : "bg-[#8a877f]"}`}
        >
          <span
            className={`absolute top-1 left-1 size-4 rounded-full bg-white transition-transform duration-150 ${shown ? "translate-x-4" : ""}`}
          />
        </span>
        <span className="min-w-[4.5em] text-left max-md:hidden">{shown ? "In stock" : "Call"}</span>
      </button>
      {error && (
        <p role="alert" className="max-w-[180px] text-[0.8rem] font-semibold text-[#b91c1c]">
          {error}
        </p>
      )}
    </>
  );
}
