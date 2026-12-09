import { Activity, Baby, HeartPulse, Smile, Sparkles, Stethoscope, type LucideIcon } from "lucide-react";
import type { ServiceIconName } from "@/data/services";

const icons: Record<ServiceIconName, LucideIcon> = {
  stethoscope: Stethoscope,
  baby: Baby,
  sparkles: Sparkles,
  smile: Smile,
  activity: Activity,
  "heart-pulse": HeartPulse,
};

export function ServiceIcon({ name, className }: { name: ServiceIconName; className?: string }) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden="true" />;
}
