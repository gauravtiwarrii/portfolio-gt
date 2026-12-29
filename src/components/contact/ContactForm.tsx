"use client";

import { ArrowUpRight, Check, LoaderCircle, Send } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { type Resolver, useForm } from "react-hook-form";
import { type ContactFields, type ContactResponse, mailtoDraft, OPPORTUNITIES } from "@/lib/contact";

interface ContactFormProps {
  email: string;
  /** False when no email provider is set up. The form then writes a draft. */
  configured: boolean;
}

type Outcome = { kind: "sent"; name: string } | { kind: "error"; message: string } | null;

/** Loaded with the first touch of the form, because most visitors never write. */
const loadRules = () => import("./rules");

const checkFields: Resolver<ContactFields> = async (values, context, options) => {
  const loaded = await loadRules().catch(() => null);
  // Without the rules the server still checks every field.
  return loaded ? loaded.rules(values, context, options) : { values, errors: {} };
};

export function ContactForm({ email, configured }: ContactFormProps) {
  const id = useId();
  const [canSend, setCanSend] = useState(configured);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const openedAt = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFields>({
    resolver: checkFields,
    defaultValues: { name: "", email: "", subject: "", message: "" },
    // An error that appears on leaving a field would push the button away from
    // the click that caused it, so checking starts when the form is sent.
    mode: "onSubmit",
  });

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (outcome) result.current?.focus();
  }, [outcome]);

  async function send(values: ContactFields) {
    if (!canSend) {
      window.location.assign(mailtoDraft(email, values));
      return;
    }
    setOutcome(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          website: honeypot.current?.value ?? "",
          elapsed: Date.now() - openedAt.current,
        }),
      });
      const body = (await response.json()) as ContactResponse;
      // Success is only ever what the server confirmed.
      if (response.ok && body.ok) {
        setOutcome({ kind: "sent", name: values.name.split(" ")[0] ?? values.name });
        reset();
        return;
      }
      if (!body.ok) {
        for (const [field, message] of Object.entries(body.fields ?? {})) {
          setError(field as keyof ContactFields, { message });
        }
        if (body.error === "not_configured") setCanSend(false);
        setOutcome({ kind: "error", message: body.message });
      }
    } catch {
      setOutcome({
        kind: "error",
        message: "Your message wasn't sent because the connection dropped. Try again, or email me instead.",
      });
    }
  }

  const field = (name: keyof ContactFields) => ({
    id: `${id}-${name}`,
    className: "field",
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
    ...register(name),
  });
  const error = (name: keyof ContactFields) =>
    errors[name] ? (
      <p id={`${id}-${name}-error`} className="field-error">
        {errors[name]?.message}
      </p>
    ) : null;

  if (outcome?.kind === "sent") {
    return (
      <div ref={result} tabIndex={-1} role="status" className="contact-panel outline-none">
        <span className="grid size-11 place-items-center rounded-full bg-green-soft text-green">
          <Check size={22} aria-hidden="true" />
        </span>
        <p className="mt-6 text-title">Sent. Thank you, {outcome.name}.</p>
        <p className="mt-3 max-w-[28rem] text-fg-2">
          Your message is on its way to my inbox. I&apos;ll reply to the address you gave.
        </p>
        <button type="button" className="btn btn-line mt-8" onClick={() => setOutcome(null)}>
          Write another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(send)(event)}
      onFocus={() => void loadRules().catch(() => null)}
      noValidate
      className="contact-panel grid gap-6"
    >
      {outcome?.kind === "error" ? (
        <div ref={result} tabIndex={-1} role="alert" className="rounded-2 border border-red p-4 outline-none">
          <p>{outcome.message}</p>
          <a href={mailtoDraft(email, getValues())} className="link mt-2 inline-block font-medium">
            Open this message in my email app
          </a>
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className="field-label">
            Name
          </label>
          <input type="text" autoComplete="name" {...field("name")} />
          {error("name")}
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="field-label">
            Email
          </label>
          <input type="email" autoComplete="email" inputMode="email" {...field("email")} />
          {error("email")}
        </div>
      </div>

      <fieldset aria-describedby={errors.opportunity ? `${id}-opportunity-error` : undefined}>
        <legend className="field-label">What is this about?</legend>
        <div className="flex flex-wrap gap-2">
          {OPPORTUNITIES.map((option) => (
            <label key={option} className="choice">
              <input type="radio" value={option} className="sr-only" {...register("opportunity")} />
              {option}
            </label>
          ))}
        </div>
        {error("opportunity")}
      </fieldset>

      <div>
        <label htmlFor={`${id}-subject`} className="field-label">
          Subject
        </label>
        <input type="text" autoComplete="off" {...field("subject")} />
        {error("subject")}
      </div>

      <div>
        <label htmlFor={`${id}-message`} className="field-label">
          Message
        </label>
        <textarea rows={6} {...field("message")} />
        {error("message")}
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Leave this empty</label>
        <input ref={honeypot} id={`${id}-website`} type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className="btn btn-solid btn-lg" disabled={isSubmitting}>
          {canSend ? (
            <>
              {isSubmitting ? "Sending" : "Send Message"}
              {isSubmitting ? (
                <LoaderCircle size={17} className="spin" aria-hidden="true" />
              ) : (
                <Send size={17} aria-hidden="true" />
              )}
            </>
          ) : (
            <>
              Open in my email app <ArrowUpRight size={17} aria-hidden="true" />
            </>
          )}
        </button>
        <p className="max-w-[22rem] text-small text-fg-3">
          {canSend
            ? "Your details are used to reply to you and nothing else."
            : "This form isn't connected to an email service, so it writes the email for you to send."}
        </p>
      </div>
    </form>
  );
}
