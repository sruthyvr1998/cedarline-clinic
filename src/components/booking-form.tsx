"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { z } from "@/lib/zod";
import { CalendarCheck, CircleCheck } from "lucide-react";
import {
  BOOKING_ERROR_KEYS,
  BOOKING_WINDOW_DAYS,
  FRIDAY_OPENING,
  addDays,
  availableSlots,
  bookingSchema,
  todayInDubai,
  type BookingDefaults,
  type BookingErrorKey,
  type BookingFieldErrors,
  type BookingInput,
} from "@/lib/booking";
import { formatIsoDate, formatTimeOfDay } from "@/lib/intl";
import { trackEvent } from "@/lib/analytics";
import { readLeadSource } from "@/lib/lead-source";
import { requestAppointment, type BookingResult } from "@/app/[locale]/book/actions";
import { TurnstileCheck } from "@/components/turnstile-check";

/** The answer from the server, plus the address the confirmation email goes to. */
type Confirmation = Extract<BookingResult, { ok: true }> & { email: string };

/** A service in the page's language, for the dropdown. */
export type ServiceOption = { slug: string; name: string };

// The order errors are checked in, so we can move focus to the first one.
const FIELD_ORDER: (keyof BookingInput)[] = ["fullName", "phone", "email", "service", "date", "time", "notes", "consent"];

const NOTES_MAX = 500;

function emptyForm({ service = "", date = "", time = "" }: Partial<BookingDefaults> = {}): BookingInput {
  return { fullName: "", phone: "", email: "", service, date, time, notes: "", consent: false as true };
}

function isErrorKey(key: string): key is BookingErrorKey {
  return (BOOKING_ERROR_KEYS as readonly string[]).includes(key);
}

const inputClass =
  "mt-1 block w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";

// Phone numbers and email addresses are written left to right in Arabic too.
// They stay aligned with the other fields on Arabic pages.
const ltrInputClass = "rtl:text-right";

/** false in the HTML from the server, true once React is running in the browser. */
function useIsReady(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

type BookingFormProps = {
  services: ServiceOption[];
  clinicName: string;
  /** Set when confirmation emails are switched on: the form then shows the Turnstile spam check. */
  turnstileSiteKey?: string;
  initialService: string;
  initialDate?: string;
  initialTime?: string;
};

// The initial values come from ?service=, ?date= and ?time= in the URL. They are read and
// checked on the server in book/page.tsx, so only valid, open choices arrive here.
export function BookingForm({ initialService, initialDate = "", initialTime = "", ...props }: BookingFormProps) {
  // With Cache Components, Next.js does not remove this page when the patient leaves it:
  // it hides it with React's <Activity>, so old values and errors would still be there on
  // the next visit. The cleanup below runs when the page is hidden and changes the key,
  // so React builds a fresh form on every visit, with the choices from the new URL.
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => {
    return () => setVisit((count) => count + 1);
  }, []);

  return (
    <BookingRequestForm
      key={`${visit}-${initialService}-${initialDate}-${initialTime}`}
      defaults={{ service: initialService, date: initialDate, time: initialTime }}
      {...props}
    />
  );
}

function BookingRequestForm({
  defaults,
  services,
  clinicName,
  turnstileSiteKey,
}: {
  defaults: BookingDefaults;
  services: ServiceOption[];
  clinicName: string;
  turnstileSiteKey?: string;
}) {
  const t = useTranslations("BookingForm");
  const locale = useLocale();
  const [values, setValues] = useState<BookingInput>(() => emptyForm(defaults));
  const [errors, setErrors] = useState<BookingFieldErrors>({});
  const [formMessage, setFormMessage] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isPending, startTransition] = useTransition();
  const [today] = useState(() => todayInDubai());
  const formRef = useRef<HTMLFormElement>(null);
  const isReady = useIsReady();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const emailsOn = !!turnstileSiteKey;

  /** Each spam-check token works once: after any answer except success, get a new one. */
  function newTurnstileToken() {
    if (!emailsOn) return;
    setTurnstileToken(null);
    setTurnstileReset((count) => count + 1);
  }

  const fridayOpening = formatTimeOfDay(locale, FRIDAY_OPENING);

  /** Turns an error key from the schema (browser or server) into a sentence in the page's language. */
  function errorText(key: string | undefined): string | undefined {
    if (!key) return undefined;
    if (!isErrorKey(key)) return t("checkFields");
    return t(`errors.${key}`, { days: String(BOOKING_WINDOW_DAYS), time: fridayOpening });
  }

  function update<K extends keyof BookingInput>(key: K, value: BookingInput[K]) {
    setValues((current) => {
      const next = { ...current, [key]: value };
      // If the new date is a Friday, a morning time is no longer available.
      if (key === "date" && next.time && !availableSlots(String(value)).includes(next.time)) {
        next.time = "";
      }
      return next;
    });
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function showErrors(fieldErrors: BookingFieldErrors) {
    setErrors(fieldErrors);
    setFormMessage(t("checkFields"));
    const firstInvalid = FIELD_ORDER.find((key) => fieldErrors[key]?.length);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage("");

    // 1. Check in the browser first, so the patient gets instant feedback.
    const check = bookingSchema.safeParse(values);
    if (!check.success) {
      showErrors(z.flattenError(check.error).fieldErrors as BookingFieldErrors);
      return;
    }

    // 2. With confirmation emails on, the spam check must have given us a token.
    if (emailsOn && !turnstileToken) {
      setFormMessage(t("verificationRequired"));
      return;
    }

    // 3. Send to the Server Action, which checks the same rules again on the server.
    //    Where the visitor came from goes with it, for the clinic's lead tracking.
    const email = values.email;
    const leadSource = readLeadSource();
    startTransition(async () => {
      try {
        const result = await requestAppointment(values, {
          locale,
          turnstileToken: turnstileToken ?? undefined,
          leadSource,
        });
        if (result.ok) {
          // Google Analytics (only if the visitor allowed it): a booking request, and where it
          // came from. No personal or health details: not even the service.
          trackEvent("generate_lead", { lead_source: leadSource?.source ?? "unknown" });
          setConfirmation({ ...result, email });
          setValues(emptyForm());
          setErrors({});
        } else {
          newTurnstileToken();
          if (result.formError === "verificationFailed") setFormMessage(t("verificationFailed"));
          else showErrors(result.fieldErrors);
        }
      } catch {
        newTurnstileToken();
        setFormMessage(t("failed"));
      }
    });
  }

  if (confirmation) {
    const serviceName = services.find((service) => service.slug === confirmation.service)?.name ?? confirmation.service;
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-8 text-center" role="status">
        <CircleCheck className="mx-auto size-12 text-brand-600" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-bold text-slate-900">{t("received")}</h2>
        <p className="mt-2 text-slate-700">{t("receivedText")}</p>
        <dl className="mx-auto mt-6 max-w-sm space-y-2 rounded-xl bg-white p-4 text-start text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">{t("reference")}</dt>
            <dd className="font-semibold text-slate-900">{confirmation.reference}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">{t("service")}</dt>
            <dd className="font-medium text-slate-900">{serviceName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">{t("dateLabel")}</dt>
            <dd className="text-end font-medium text-slate-900">{formatIsoDate(locale, confirmation.date)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">{t("timeLabel")}</dt>
            <dd className="font-medium text-slate-900">{formatTimeOfDay(locale, confirmation.time)}</dd>
          </div>
        </dl>
        {confirmation.confirmationEmail && (
          <p className="mx-auto mt-4 max-w-sm text-sm text-slate-600">
            {t.rich("emailOnItsWay", {
              email: confirmation.email,
              // An email address is written left to right, also on Arabic pages.
              address: (chunks) => (
                <span dir="ltr" className="font-medium text-slate-900">
                  {chunks}
                </span>
              ),
            })}
          </p>
        )}
        <button
          type="button"
          className="mt-6 rounded-full border border-brand-600 px-5 py-2 font-semibold text-brand-700 hover:bg-white"
          onClick={() => setConfirmation(null)}
        >
          {t("bookAnother")}
        </button>
      </div>
    );
  }

  const slots = availableSlots(values.date);

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      {/* The HTML arrives before the JavaScript. Until the form is ready it stays disabled, so
          nothing typed is lost and it cannot be submitted without handleSubmit. */}
      <fieldset disabled={!isReady} className="min-w-0 space-y-5">
        {formMessage && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
            {formMessage}
          </p>
        )}

        <Field id="fullName" label={t("fullName")} error={errorText(errors.fullName?.[0])}>
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            value={values.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            aria-invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            className={`${inputClass} ${errors.fullName ? "border-red-500" : "border-slate-300"}`}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="phone" label={t("phone")} hint={t("phoneHint")} error={errorText(errors.phone?.[0])}>
            <input
              id="phone"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder="050 123 4567"
              value={values.phone}
              onChange={(e) => update("phone", e.target.value)}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
              className={`${inputClass} ${ltrInputClass} ${errors.phone ? "border-red-500" : "border-slate-300"}`}
            />
          </Field>

          <Field
            id="email"
            label={t("email")}
            hint={emailsOn ? t("emailHint") : undefined}
            error={errorText(errors.email?.[0])}
          >
            <input
              id="email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              value={values.email}
              onChange={(e) => update("email", e.target.value)}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : emailsOn ? "email-hint" : undefined}
              className={`${inputClass} ${ltrInputClass} ${errors.email ? "border-red-500" : "border-slate-300"}`}
            />
          </Field>
        </div>

        <Field id="service" label={t("service")} error={errorText(errors.service?.[0])}>
          <select
            id="service"
            name="service"
            value={values.service}
            onChange={(e) => update("service", e.target.value)}
            aria-invalid={!!errors.service}
            aria-describedby={errors.service ? "service-error" : undefined}
            className={`${inputClass} ${errors.service ? "border-red-500" : "border-slate-300"}`}
          >
            <option value="">{t("chooseService")}</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="date"
            label={t("date")}
            hint={t("dateHint", { days: String(BOOKING_WINDOW_DAYS) })}
            error={errorText(errors.date?.[0])}
          >
            <input
              id="date"
              name="date"
              type="date"
              min={today}
              max={addDays(today, BOOKING_WINDOW_DAYS)}
              value={values.date}
              onChange={(e) => update("date", e.target.value)}
              aria-invalid={!!errors.date}
              aria-describedby={errors.date ? "date-error" : "date-hint"}
              className={`${inputClass} ${errors.date ? "border-red-500" : "border-slate-300"}`}
            />
          </Field>

          <Field
            id="time"
            label={t("time")}
            hint={t("timeHint", { time: fridayOpening })}
            error={errorText(errors.time?.[0])}
          >
            <select
              id="time"
              name="time"
              value={values.time}
              onChange={(e) => update("time", e.target.value)}
              aria-invalid={!!errors.time}
              aria-describedby={errors.time ? "time-error" : "time-hint"}
              className={`${inputClass} ${errors.time ? "border-red-500" : "border-slate-300"}`}
            >
              <option value="">{t("chooseTime")}</option>
              {slots.map((time) => (
                <option key={time} value={time}>
                  {formatTimeOfDay(locale, time)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          id="notes"
          label={t("notes")}
          // Passed as text, so the count looks the same on the server and in every browser.
          hint={t("notesCount", { count: String(values.notes?.length ?? 0), max: String(NOTES_MAX) })}
          error={errorText(errors.notes?.[0])}
        >
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={NOTES_MAX}
            placeholder={t("notesPlaceholder")}
            value={values.notes}
            onChange={(e) => update("notes", e.target.value)}
            aria-invalid={!!errors.notes}
            aria-describedby={errors.notes ? "notes-error" : "notes-hint"}
            className={`${inputClass} ${errors.notes ? "border-red-500" : "border-slate-300"}`}
          />
        </Field>

        <div>
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input
              name="consent"
              type="checkbox"
              checked={values.consent}
              onChange={(e) => update("consent", e.target.checked as true)}
              aria-invalid={!!errors.consent}
              aria-describedby={errors.consent ? "consent-error" : undefined}
              className="mt-0.5 size-4 rounded border-slate-300 accent-brand-600"
            />
            {t("consent", { clinic: clinicName })}
          </label>
          {errors.consent && (
            <p id="consent-error" className="mt-1 text-sm text-red-600">
              {errorText(errors.consent[0])}
            </p>
          )}
        </div>

        {turnstileSiteKey && (
          <TurnstileCheck
            siteKey={turnstileSiteKey}
            locale={locale}
            resetKey={turnstileReset}
            onToken={setTurnstileToken}
          />
        )}

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <CalendarCheck className="size-5" aria-hidden="true" />
          {isPending ? t("sending") : t("submit")}
        </button>
      </fieldset>
    </form>
  );
}

/** Label + input + hint/error text, wired together for screen readers. */
function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
