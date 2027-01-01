"use client";

import { useActionState } from "react";
import { logInAction, type Result } from "@/app/admin/actions";
import { attempt } from "./attempt";
import { inputClass, primaryButton } from "./ui";

export function LoginForm() {
  const [result, logIn, pending] = useActionState<Result, FormData>(
    (previous, form) => attempt(() => logInAction(previous, form)),
    {},
  );
  return (
    <form action={logIn} className="grid gap-4">
      <div>
        <label htmlFor="password" className="mb-1 block text-[0.9rem] font-bold text-ink">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-invalid={Boolean(result.error)}
          aria-describedby="login-error"
          className={inputClass}
        />
        <p id="login-error" role="alert" className="mt-1 text-[0.9rem] font-semibold text-[#b91c1c]">
          {result.error}
        </p>
      </div>
      <button type="submit" className={primaryButton} disabled={pending}>
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
