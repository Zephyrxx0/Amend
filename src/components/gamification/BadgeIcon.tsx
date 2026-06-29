"use client";

import { Eye, Droplets, Heart, Wrench, type LucideProps } from "lucide-react";
import { BADGE_DEFINITIONS } from "@/lib/constants";

type IconComponent = React.ForwardRefExoticComponent<Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>>;

const iconMap: Record<string, IconComponent> = {
  eye: Eye,
  droplets: Droplets,
  heart: Heart,
  wrench: Wrench,
};

function getBadgeDescription(name: string): string {
  return BADGE_DEFINITIONS.find((b) => b.name === name)?.description ?? name;
}

interface BadgeIconProps {
  icon: string;
  name: string;
  size?: number;
  showTooltip?: boolean;
}

export function BadgeIcon({ icon, name, size = 16, showTooltip = true }: BadgeIconProps) {
  const IconComponent = iconMap[icon];
  if (!IconComponent) return null;

  return (
    <span
      title={showTooltip ? `${name} — ${getBadgeDescription(name)}` : undefined}
      aria-label={`${name} badge`}
      className="inline-flex"
    >
      <IconComponent size={size} className="text-amber-600" />
    </span>
  );
}
