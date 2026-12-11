import { Info, TriangleAlert } from "lucide-react";
import type { Notice } from "@/lib/notice";

const tones = {
  info: { className: "bg-brand-700 text-white", Icon: Info },
  warning: { className: "border-b border-amber-300 bg-amber-100 text-amber-950", Icon: TriangleAlert },
} as const;

type NoticeLabels = Record<Notice["tone"], string>;

// The staff area is English-only, so the preview there uses these.
const ENGLISH_LABELS: NoticeLabels = { info: "Clinic notice", warning: "Important notice" };

/**
 * The notice bar. Used on the live site (with labels in the page's language) and as the
 * preview in the staff editor. Staff may type the notice in English or Arabic, so
 * dir="auto" lets the browser pick the direction from the text itself.
 */
export function NoticeBanner({ notice, labels = ENGLISH_LABELS }: { notice: Notice; labels?: NoticeLabels }) {
  if (!notice.message) return null;
  const { className, Icon } = tones[notice.tone];

  return (
    <aside aria-label={labels[notice.tone]} className={className}>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm font-medium sm:px-6">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <p dir="auto">{notice.message}</p>
      </div>
    </aside>
  );
}
