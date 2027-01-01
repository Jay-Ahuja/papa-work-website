"use client";

import { type ReactNode, useEffect, useId, useRef, useState, useTransition } from "react";
import type { Result } from "@/app/admin/actions";
import { attempt } from "./attempt";
import { dangerButton, plainButton, primaryButton } from "./ui";

interface FormDialogProps {
  title: string;
  children: ReactNode;
  confirm: string;
  danger?: boolean;
  action: (form: FormData) => Promise<Result | undefined>;
  onClose: () => void;
}

/** Asks first, or asks for one more detail, and then runs a change. Open for as long as it is rendered. */
export function FormDialog({ title, children, confirm, danger, action, onClose }: FormDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[min(480px,calc(100vw-2rem))] border-none bg-white p-6 text-left font-body text-graphite backdrop:bg-black-60"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          startTransition(async () => {
            const result = await attempt(() => action(form));
            if (result?.error) setError(result.error);
            else dialog.current?.close();
          });
        }}
      >
        <h2 id={titleId} className="mb-3 font-display text-[1.6rem] leading-tight font-normal text-ink">
          {title}
        </h2>
        <div className="text-[0.95rem]">{children}</div>
        {error && (
          <p role="alert" className="mt-3 font-semibold text-[#b91c1c]">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" className={plainButton} disabled={pending} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="submit" className={danger ? dangerButton : primaryButton} disabled={pending}>
            {pending ? "Working…" : confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface ActionDialogProps extends Omit<FormDialogProps, "onClose"> {
  trigger: ReactNode;
  triggerClass: string;
  triggerLabel?: string;
}

/** A button that opens a FormDialog. */
export function ActionDialog({ trigger, triggerClass, triggerLabel, ...dialog }: ActionDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={triggerClass} aria-label={triggerLabel} onClick={() => setOpen(true)}>
        {trigger}
      </button>
      {open && <FormDialog {...dialog} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Runs a change straight away, for things that are easy to undo. */
export function ActionButton({
  action,
  className,
  label,
  children,
}: {
  action: () => Promise<Result>;
  className: string;
  label?: string;
  children: ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        className={className}
        aria-label={label}
        disabled={pending}
        onClick={() => startTransition(async () => setError((await attempt(action)).error ?? ""))}
      >
        {pending ? "Working…" : children}
      </button>
      {error && (
        <span role="alert" className="max-w-[260px] text-right text-[0.85rem] font-semibold text-[#b91c1c]">
          {error}
        </span>
      )}
    </span>
  );
}
