"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Gift,
  LayoutDashboard,
  Scissors,
  Settings,
  Sparkles,
  UserRound,
  Users,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  overview: LayoutDashboard,
  bookings: CalendarDays,
  membership: WalletCards,
  profile: UserRound,
  services: Scissors,
  barbers: UsersRound,
  customers: Users,
  rewards: Gift,
  settings: Settings,
  styles: Sparkles,
} as const;

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  exact?: boolean;
}

/** Sidebar on desktop, horizontally scrollable tab bar on mobile. */
export function DashboardNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const isActive = (item: NavItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <nav aria-label="Dashboard" className="border-b border-beige lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:border-b-0 lg:border-r">
      <ul className="flex gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] lg:flex-col lg:px-4 lg:py-8">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(item);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 whitespace-nowrap rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors",
                  active ? "bg-green text-ivory" : "text-charcoal-soft hover:bg-beige/70 hover:text-charcoal",
                )}
              >
                <Icon className="size-4" strokeWidth={1.6} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
