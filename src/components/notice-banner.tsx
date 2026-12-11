import { Info, TriangleAlert } from "lucide-react";
import type { Notice } from "@/lib/notice";

const tones = {
  info: { label: "Clinic notice", className: "bg-brand-700 text-white", Icon: Info },
  warning: {
    label: "Important notice",
    className: "border-b border-amber-300 bg-amber-100 text-amber-950",
    Icon: TriangleAlert,
  },
} as const;

/** The notice bar. Used on the live site and as the preview in the staff editor. */
export function NoticeBanner({ notice }: { notice: Notice }) {
  if (!notice.message) return null;
  const { label, className, Icon } = tones[notice.tone];

  return (
    <aside aria-label={label} className={className}>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm font-medium sm:px-6">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <p>{notice.message}</p>
      </div>
    </aside>
  );
}
