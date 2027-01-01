import { type FormEvent, type InputHTMLAttributes, useState } from "react";
import { PHONE } from "@/lib/site";
import { formatTotal, type Quote, savedUtm } from "./useQuote";

const emptyForm = {
  name: "",
  company: "",
  email: "",
  phone: "",
  delivery_address: "",
  delivery_date: "",
  notes: "",
};

export type QuoteForm = typeof emptyForm;
export const useQuoteForm = () => useState<QuoteForm>(emptyForm);

const sectionLabel = "mb-3 font-code text-[0.65rem] font-bold tracking-[0.14em] text-stone uppercase";

function Field({
  label,
  full,
  ...input
}: { label: string; full?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={full ? "col-span-full" : undefined}>
      <label
        htmlFor={`quote-${input.name}`}
        className="mb-1 block font-code text-[0.7rem] tracking-[0.08em] text-slate uppercase"
      >
        {label}
      </label>
      <input
        id={`quote-${input.name}`}
        {...input}
        className="w-full border border-line px-3.5 py-2.5 font-body text-[0.9rem] outline-none"
      />
    </div>
  );
}

export function QuoteModal({
  quote,
  form,
  setForm,
  error,
  setError,
  onClose,
  onSubmitted,
}: {
  quote: Quote;
  form: QuoteForm;
  setForm: (update: (prev: QuoteForm) => QuoteForm) => void;
  error: string;
  setError: (message: string) => void;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const { items, total } = quote;

  const bind = (name: keyof QuoteForm) => ({
    name,
    value: form[name],
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      setForm((prev) => ({ ...prev, [name]: value }));
    },
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items, utm: savedUtm() }),
      });
      if (!res.ok) throw new Error("Failed to submit quote");
      quote.clearSaved();
      onSubmitted();
    } catch {
      setError(`Something went wrong. Please call us at ${PHONE}.`);
    }
  }

  return (
    <div className="fixed inset-0 z-1000 flex items-center justify-center bg-black-60 p-4" onClick={onClose}>
      <div
        data-testid="quote-modal"
        className="relative max-h-[90vh] w-full max-w-[640px] overflow-y-auto bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-brand px-8 py-6 text-white">
          <div className="font-display text-[1.75rem] tracking-[0.04em]">REQUEST A QUOTE</div>
          <div className="mt-1 font-code text-[0.7rem] tracking-[0.1em] opacity-80">
            {items.length} ITEM{items.length !== 1 ? "S" : ""} · EST. ${formatTotal(total)}
          </div>
        </div>

        <form onSubmit={submit} className="p-8">
          {error && <div className="mb-6 bg-[#fee2e2] px-4 py-3 font-code text-[0.8rem] text-danger">{error}</div>}

          <div className="mb-8">
            <div className={sectionLabel}>YOUR ITEMS</div>
            {items.map((item) => (
              <div key={item.sku} className="flex items-center justify-between border-b border-mist py-2">
                <div>
                  <div className="text-[0.9rem] font-semibold">{item.description}</div>
                  <div className="font-code text-[0.7rem] text-stone">
                    {item.sku} · {item.qty} {item.unit}
                  </div>
                </div>
                <div className="font-code font-bold">${(item.qty * item.unit_price).toFixed(2)}</div>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between border-t-2 border-ink pt-3">
              <span className="font-code text-[0.75rem] font-bold tracking-[0.1em]">ESTIMATED TOTAL</span>
              <span className="font-display text-[1.5rem]">${formatTotal(total)}</span>
            </div>
          </div>

          <div className={sectionLabel}>CONTACT INFO</div>
          <div className="mb-6 grid grid-cols-[1fr_1fr] gap-4">
            <Field label="Full Name *" type="text" required full {...bind("name")} />
            <Field label="Company" type="text" {...bind("company")} />
            <Field label="Email *" type="email" required {...bind("email")} />
            <Field label="Phone" type="tel" {...bind("phone")} />
          </div>

          <div className={sectionLabel}>DELIVERY DETAILS</div>
          <div className="mb-6 grid grid-cols-[1fr_1fr] gap-4">
            <Field
              label="Delivery Address"
              type="text"
              placeholder="Job site address"
              full
              {...bind("delivery_address")}
            />
            <Field label="Preferred Date" type="date" {...bind("delivery_date")} />
            <Field label="Notes" type="text" placeholder="Special instructions" {...bind("notes")} />
          </div>

          <div className="mb-6 font-code text-[0.7rem] leading-[1.6] text-stone">
            Prices shown are retail estimates. Contractor pricing may vary. We&apos;ll confirm availability and final
            pricing within 24 hours.
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              className="flex-1 cursor-pointer border-none bg-accent p-3.5 font-display text-[1rem] font-bold tracking-[0.1em] text-white"
            >
              SUBMIT QUOTE REQUEST
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer border border-line bg-white px-6 py-3.5 text-[0.85rem] font-semibold text-graphite"
            >
              CANCEL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
