import { phoneHref } from "@/lib/contact-links";

/**
 * A phone number that starts a call when tapped on a phone ("click to call").
 * dir="ltr" keeps "+971 4 000 0000" in this order on Arabic (right-to-left) pages.
 */
export function PhoneLink({ phone, className }: { phone: string; className?: string }) {
  return (
    <a href={phoneHref(phone)} dir="ltr" className={className}>
      {phone}
    </a>
  );
}
