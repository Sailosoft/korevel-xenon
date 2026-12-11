"use client";

// BTShell.sidebar.tsx — grouped, collapsible navigation with active state and
// a mobile drawer. Collapsed sections persist in localStorage.

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Sparkles, X } from "lucide-react";
import type {
  BTNavSection,
  BTShellProfile,
  BTShellTheme,
} from "./BTShell.config";

export interface BTShellSidebarProps {
  theme: BTShellTheme;
  brand: string;
  sections: BTNavSection[];
  isOpen: boolean;
  onClose: () => void;
  /** Called on nav link click; closes the drawer only on mobile. */
  onNavigate?: () => void;
  profile?: BTShellProfile;
  storageKey?: string;
}

export function BTShellSidebar({
  theme,
  brand,
  sections,
  isOpen,
  onClose,
  onNavigate,
  profile,
  storageKey = "bt-shell-collapsed-sections",
}: BTShellSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) setCollapsed(JSON.parse(raw) as Record<string, boolean>);
      } catch {
        // Storage can be unavailable in private mode; collapsing still works.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  const toggleSection = (id: string) => {
    setCollapsed((previous) => {
      const next = { ...previous, [id]: !previous[id] };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  };

  return (
    <aside
      className={`bt-sidebar-transition fixed inset-y-0 left-0 z-30 flex flex-col overflow-hidden md:relative ${
        theme.bgSidebar
      } ${theme.border} ${
        isOpen
          ? "w-72 translate-x-0 border-r opacity-100"
          : "w-72 -translate-x-full md:w-0 md:border-none md:opacity-0"
      }`}
    >
      <div className="bt-scroll flex h-full w-72 flex-shrink-0 flex-col overflow-y-auto">
        <div className="flex items-center justify-between p-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-7 w-7 text-amber-300" />
            <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-lg font-bold text-transparent">
              {brand}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-amber-100 hover:bg-white/10 hover:text-white md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-3 px-3 pb-4">
          {sections.map((section) => {
            const isCollapsed = Boolean(collapsed[section.id]);
            return (
              <div key={section.id}>
                <button
                  type="button"
                  onClick={() => section.collapsible && toggleSection(section.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200/70 ${
                    section.collapsible ? "hover:bg-white/5" : "cursor-default"
                  }`}
                >
                  {section.label}
                  {section.collapsible && (
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        isCollapsed ? "-rotate-90" : ""
                      }`}
                    />
                  )}
                </button>

                {!isCollapsed && (
                  <div className="mt-1 space-y-0.5">
                    {section.items.map((item) => {
                      const prefixActive = (item.activePrefixes ?? []).some(
                        (prefix) =>
                          pathname === prefix ||
                          pathname.startsWith(`${prefix}/`),
                      );
                      const isActive = item.exact
                        ? pathname === item.href || prefixActive
                        : item.href === "/modules/bunny-tools"
                          ? pathname === item.href
                          : pathname === item.href ||
                            pathname.startsWith(`${item.href}/`) ||
                            prefixActive;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={onNavigate}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                            isActive
                              ? "bg-amber-400/20 font-semibold text-amber-100 ring-1 ring-amber-400/30"
                              : "text-amber-50/75 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <item.icon className="h-4 w-4 flex-shrink-0" />
                          <span className="flex-1 truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {profile && (
          <div className="border-t border-white/10 p-4">
            <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-400/25 font-bold text-amber-100">
                {profile.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {profile.name}
                </p>
                <p className="truncate text-xs text-amber-100/70">
                  {profile.subtitle}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

export default BTShellSidebar;
