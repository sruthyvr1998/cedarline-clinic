"use client";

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
import { services } from "@/data/services";
import {
  BOOKING_WINDOW_DAYS,
  addDays,
  availableSlots,
  bookingSchema,
  formatTime,
  todayInDubai,
  type BookingDefaults,
  type BookingFieldErrors,
  type BookingInput,
} from "@/lib/booking";
import { requestAppointment, type BookingResult } from "@/app/book/actions";

type Confirmation = Extract<BookingResult, { ok: true }>;

// The order errors are checked in, so we can move focus to the first one.
const FIELD_ORDER: (keyof BookingInput)[] = ["fullName", "phone", "email", "service", "date", "time", "notes", "consent"];

function emptyForm({ service = "", date = "", time = "" }: Partial<BookingDefaults> = {}): BookingInput {
  return { fullName: "", phone: "", email: "", service, date, time, notes: "", consent: false as true };
}

/** "2026-11-25" -> "Wednesday, 25 November 2026" */
function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${isoDate}T00:00:00Z`));
}

const inputClass =
  "mt-1 block w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20";

/** false in the HTML from the server, true once React is running in the browser. */
function useIsReady(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

type BookingFormProps = { initialService: string; initialDate?: string; initialTime?: string };

// The initial values come from ?service=, ?date= and ?time= in the URL. They are read and
// checked on the server in book/page.tsx, so only valid, open choices arrive here.
export function BookingForm({ initialService, initialDate = "", initialTime = "" }: BookingFormProps) {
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
    />
  );
}

function BookingRequestForm({ defaults }: { defaults: BookingDefaults }) {
  const [values, setValues] = useState<BookingInput>(() => emptyForm(defaults));
  const [errors, setErrors] = useState<BookingFieldErrors>({});
  const [formMessage, setFormMessage] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isPending, startTransition] = useTransition();
  const [today] = useState(() => todayInDubai());
  const formRef = useRef<HTMLFormElement>(null);
  const isReady = useIsReady();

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

  function showErrors(fieldErrors: BookingFieldErrors, message: string) {
    setErrors(fieldErrors);
    setFormMessage(message);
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
      showErrors(z.flattenError(check.error).fieldErrors as BookingFieldErrors, "Please check the highlighted fields.");
      return;
    }

    // 2. Send to the Server Action, which checks the same rules again on the server.
    startTransition(async () => {
      try {
        const result = await requestAppointment(values);
        if (result.ok) {
          setConfirmation(result);
          setValues(emptyForm());
          setErrors({});
        } else {
          showErrors(result.fieldErrors, result.message);
        }
      } catch {
        setFormMessage("Something went wrong. Please try again, or call us to book.");
      }
    });
  }

  if (confirmation) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-8 text-center" role="status">
        <CircleCheck className="mx-auto size-12 text-brand-600" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-bold text-slate-900">Request received</h2>
        <p className="mt-2 text-slate-700">
          Thank you. Our reception team will call you to confirm your appointment.
        </p>
        <dl className="mx-auto mt-6 max-w-sm space-y-2 rounded-xl bg-white p-4 text-left text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Reference</dt>
            <dd className="font-semibold text-slate-900">{confirmation.reference}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Service</dt>
            <dd className="font-medium text-slate-900">{confirmation.serviceName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Date</dt>
            <dd className="text-right font-medium text-slate-900">{formatDate(confirmation.date)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Time</dt>
            <dd className="font-medium text-slate-900">{formatTime(confirmation.time)}</dd>
          </div>
        </dl>
        <button
          type="button"
          className="mt-6 rounded-full border border-brand-600 px-5 py-2 font-semibold text-brand-700 hover:bg-white"
          onClick={() => setConfirmation(null)}
        >
          Book another appointment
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

        <Field id="fullName" label="Full name" error={errors.fullName?.[0]}>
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
          <Field id="phone" label="Mobile number" hint="UAE mobile, e.g. 050 123 4567" error={errors.phone?.[0]}>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="050 123 4567"
              value={values.phone}
              onChange={(e) => update("phone", e.target.value)}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
              className={`${inputClass} ${errors.phone ? "border-red-500" : "border-slate-300"}`}
            />
          </Field>

          <Field id="email" label="Email" error={errors.email?.[0]}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => update("email", e.target.value)}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={`${inputClass} ${errors.email ? "border-red-500" : "border-slate-300"}`}
            />
          </Field>
        </div>

        <Field id="service" label="Service" error={errors.service?.[0]}>
          <select
            id="service"
            name="service"
            value={values.service}
            onChange={(e) => update("service", e.target.value)}
            aria-invalid={!!errors.service}
            aria-describedby={errors.service ? "service-error" : undefined}
            className={`${inputClass} ${errors.service ? "border-red-500" : "border-slate-300"}`}
          >
            <option value="">Choose a service</option>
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
            label="Preferred date"
            hint={`Up to ${BOOKING_WINDOW_DAYS} days ahead`}
            error={errors.date?.[0]}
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

          <Field id="time" label="Preferred time" hint="Fridays from 2:00 PM" error={errors.time?.[0]}>
            <select
              id="time"
              name="time"
              value={values.time}
              onChange={(e) => update("time", e.target.value)}
              aria-invalid={!!errors.time}
              aria-describedby={errors.time ? "time-error" : "time-hint"}
              className={`${inputClass} ${errors.time ? "border-red-500" : "border-slate-300"}`}
            >
              <option value="">Choose a time</option>
              {slots.map((time) => (
                <option key={time} value={time}>
                  {formatTime(time)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field id="notes" label="Notes (optional)" hint={`${values.notes?.length ?? 0}/500`} error={errors.notes?.[0]}>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={500}
            placeholder="Anything we should know before your visit?"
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
            I agree that Cedarline Clinic may contact me by phone or email about this appointment.
          </label>
          {errors.consent && (
            <p id="consent-error" className="mt-1 text-sm text-red-600">
              {errors.consent[0]}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <CalendarCheck className="size-5" aria-hidden="true" />
          {isPending ? "Sending request…" : "Request appointment"}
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
