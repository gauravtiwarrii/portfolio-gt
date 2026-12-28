"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import type { AdminResponse } from "@/lib/admin/post-input";

export function LoginForm() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = (await response.json()) as AdminResponse;
      if (result.ok) {
        router.replace("/admin");
        router.refresh();
        return;
      }
      setError(result.message);
    } catch {
      setError("The server didn't answer. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={signIn} noValidate className="mt-8 grid gap-5">
      <div>
        <label htmlFor="password" className="field-label">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            autoFocus
            className="field pr-12"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "password-error" : undefined}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-fg-3 hover:text-fg"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        <p id="password-error" role="alert" className="field-error empty:hidden">
          {error}
        </p>
      </div>
      <button type="submit" className="btn btn-solid btn-lg justify-self-start" disabled={busy}>
        {busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : null}
        {busy ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
