import { useId, useState, type MouseEvent } from "react";
import { getService as getLocalizedService, getServices } from "@/data/services";
import { BOOKING_WINDOW_DAYS, addDays, availableSlots, formatTime, isBookableDate, todayInDubai } from "@/lib/slots";
import { buildBookingUrl, type BookingChoice } from "./booking-url";
import * as S from "./styles";

// The widget is in English (the website itself also has an Arabic version).
const services = getServices("en");
const getService = (slug: string) => getLocalizedService(slug, "en");

/** Sent to the partner page when a visitor continues to the booking page (e.g. for its analytics). */
export const CONTINUE_EVENT = "cedarline:continue";

type BookingWidgetProps = {
  /** The Cedarline website the "Continue" link opens, e.g. "https://cedarline.example". */
  origin: string;
  /** The element on the partner page that holds the widget; it receives the continue event. */
  host?: HTMLElement;
  /** A service to pre-select, from data-service="dental-care" on the partner page. */
  initialService?: string;
};

/** "2026-12-11" -> "Fri 11 Dec" */
function formatShortDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

/**
 * A small booking box for partner websites: the visitor picks a service, a day and an open time,
 * then continues to the Cedarline booking page with those choices filled in. It uses the same
 * opening rules as the website (src/lib/slots.ts). Nothing is booked or sent from here.
 */
export function BookingWidget({ origin, host, initialService = "" }: BookingWidgetProps) {
  const id = useId();
  const [today] = useState(() => todayInDubai());
  const [service, setService] = useState(() => (getService(initialService) ? initialService : ""));
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  // The widget runs on the partner's page, so this is the partner's website (for lead tracking).
  const [partnerHost] = useState(() => window.location.hostname);

  const selectedService = getService(service);
  const dateIsBookable = isBookableDate(date, today);
  const dateHasError = date !== "" && !dateIsBookable;
  const slots = dateIsBookable ? availableSlots(date) : [];
  const choice: BookingChoice | null = selectedService && dateIsBookable && time ? { service, date, time } : null;

  function chooseDate(value: string) {
    setDate(value);
    // Fridays open at 2 PM: clear a morning time rather than send a time that is closed.
    if (time && !availableSlots(value).includes(time)) setTime("");
  }

  function handleContinue(event: MouseEvent<HTMLAnchorElement>) {
    if (!choice) {
      event.preventDefault();
      return;
    }
    host?.dispatchEvent(new CustomEvent<BookingChoice>(CONTINUE_EVENT, { detail: choice, bubbles: true, composed: true }));
  }

  return (
    <S.Card aria-labelledby={`${id}-title`}>
      <S.Title id={`${id}-title`}>Book at Cedarline Clinic</S.Title>
      <S.Intro>Choose a service, a day and a time. You confirm your details on our website.</S.Intro>

      <S.Field>
        <S.Label htmlFor={`${id}-service`}>Service</S.Label>
        <S.Select id={`${id}-service`} value={service} onChange={(event) => setService(event.target.value)}>
          <option value="">Choose a service</option>
          {services.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.name}
            </option>
          ))}
        </S.Select>
        {selectedService && (
          <S.Hint>
            {selectedService.durationMinutes} min · from AED {selectedService.priceFrom}
          </S.Hint>
        )}
      </S.Field>

      <S.Field>
        <S.Label htmlFor={`${id}-date`}>Day</S.Label>
        <S.Input
          id={`${id}-date`}
          type="date"
          min={today}
          max={addDays(today, BOOKING_WINDOW_DAYS)}
          value={date}
          onChange={(event) => chooseDate(event.target.value)}
          aria-invalid={dateHasError}
          aria-describedby={`${id}-date-hint`}
        />
        <S.Hint id={`${id}-date-hint`} $tone={dateHasError ? "error" : "muted"}>
          {dateHasError
            ? `Choose a day from today up to ${BOOKING_WINDOW_DAYS} days ahead.`
            : `Up to ${BOOKING_WINDOW_DAYS} days ahead. Fridays from 2:00 PM.`}
        </S.Hint>
      </S.Field>

      <S.TimeFieldset>
        <S.Legend>Time</S.Legend>
        {slots.length === 0 ? (
          <S.Hint>Choose a day to see the open times.</S.Hint>
        ) : (
          <S.TimeGrid>
            {slots.map((slot) => (
              <S.TimeOption key={slot}>
                <input
                  type="radio"
                  name={`${id}-time`}
                  value={slot}
                  checked={time === slot}
                  onChange={() => setTime(slot)}
                />
                <span>{formatTime(slot)}</span>
              </S.TimeOption>
            ))}
          </S.TimeGrid>
        )}
      </S.TimeFieldset>

      {/* A live region that is always present, so screen readers announce the summary when it appears. */}
      <S.Summary role="status">
        {choice && selectedService
          ? `${selectedService.name} · ${formatShortDate(choice.date)} · ${formatTime(choice.time)}`
          : ""}
      </S.Summary>

      {choice ? (
        <S.ContinueLink
          href={buildBookingUrl(origin, choice, partnerHost)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleContinue}
        >
          Continue to booking
          <S.VisuallyHidden> (opens in a new tab)</S.VisuallyHidden>
        </S.ContinueLink>
      ) : (
        // A link with no href cannot be followed or focused; aria-disabled tells screen readers why.
        <S.ContinueLink role="link" aria-disabled="true">
          Continue to booking
        </S.ContinueLink>
      )}

      <S.Footnote>Nothing is booked until you send the form on our website.</S.Footnote>
    </S.Card>
  );
}
