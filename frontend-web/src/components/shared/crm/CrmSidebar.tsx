import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Package2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type {
  NavigationGroup,
  NavigationItem,
} from "@/components/shared/crm/navigationTypes";

interface CrmSidebarProps {
  title: string;
  subtitle: string;
  groups: NavigationGroup[];
  collapsed: boolean;
  onToggle: () => void;
}

function isItemActive(pathname: string, item: NavigationItem) {
  if (item.to) {
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  }

  if (item.children?.length) {
    return item.children.some(
      (child) => pathname === child.to || pathname.startsWith(`${child.to}/`),
    );
  }

  return false;
}

export default function CrmSidebar({
  title,
  subtitle,
  groups,
  collapsed,
  onToggle,
}: CrmSidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const initialExpanded = useMemo(() => {
    const expanded = new Set<string>();

    groups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.children?.length && isItemActive(location.pathname, item)) {
          expanded.add(item.label);
        }
      });
    });

    return expanded;
  }, [groups, location.pathname]);

  const [expandedItems, setExpandedItems] =
    useState<Set<string>>(initialExpanded);

  const toggleExpanded = (label: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  const handleItemClick = (item: NavigationItem) => {
    if (item.children?.length) {
      if (collapsed) {
        navigate(item.children[0].to);
        return;
      }
      toggleExpanded(item.label);
      return;
    }

    if (item.to) {
      navigate(item.to);
    }
  };

  return (
    <aside
      className={cn(
        "relative flex h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300",
        collapsed ? "w-20" : "w-72",
      )}
    >
      <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Package2 className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{title}</p>
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggle}
        className="absolute -right-3 top-14 z-20 inline-flex h-7 w-7 items-center justify-center rounded-full border border-sidebar-border bg-card text-muted-foreground shadow-sm transition hover:text-foreground"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <section key={group.title} className="space-y-2">
            {!collapsed && (
              <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {group.title}
              </p>
            )}

            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isItemActive(location.pathname, item);
                const hasChildren = Boolean(item.children?.length);
                const opened = expandedItems.has(item.label);
                const Icon = item.icon;

                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        collapsed && "justify-center px-2",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                      {!collapsed && hasChildren && (
                        <ChevronDown
                          className={cn(
                            "ml-auto h-4 w-4 shrink-0 transition-transform",
                            opened && "rotate-180",
                          )}
                        />
                      )}
                    </button>

                    {!collapsed && hasChildren && opened && (
                      <div className="mt-1 space-y-1 pl-9 pr-1">
                        {item.children?.map((child) => {
                          const childActive =
                            location.pathname === child.to ||
                            location.pathname.startsWith(`${child.to}/`);

                          return (
                            <button
                              type="button"
                              key={child.to}
                              onClick={() => navigate(child.to)}
                              className={cn(
                                "w-full rounded-lg px-2 py-2 text-left text-xs font-medium transition",
                                childActive
                                  ? "bg-accent text-accent-foreground"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                              )}
                            >
                              {child.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
