import type { LucideIcon } from "lucide-react";

export interface NavigationItem {
  label: string;
  icon: LucideIcon;
  to?: string;
  children?: Array<{
    label: string;
    to: string;
  }>;
}

export interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}
