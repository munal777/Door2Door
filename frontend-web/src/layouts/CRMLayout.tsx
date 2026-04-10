import { useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import CrmSidebar from "@/components/shared/crm/CrmSidebar";
import CrmTopbar from "@/components/shared/crm/CrmTopbar";
import type { NavigationGroup } from "@/components/shared/crm/navigationTypes";
import type { User } from "@/types/auth";

interface CRMLayoutProps {
  portalTitle: string;
  portalSubtitle: string;
  groups: NavigationGroup[];
  user: User | null;
  onLogout: () => void;
  children: ReactNode;
}

function formatSectionTitle(pathname: string) {
  const segment = pathname.split("/").filter(Boolean).at(-1);

  if (!segment) {
    return "Dashboard";
  }

  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function CRMLayout({
  portalTitle,
  portalSubtitle,
  groups,
  user,
  onLogout,
  children,
}: CRMLayoutProps) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const sectionTitle = useMemo(
    () => formatSectionTitle(location.pathname),
    [location.pathname],
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <CrmSidebar
          title={portalTitle}
          subtitle={portalSubtitle}
          groups={groups}
          collapsed={collapsed}
          onToggle={() => setCollapsed((prev) => !prev)}
        />

        <div className="flex min-w-0 flex-1 flex-col bg-linear-to-b from-background via-white to-background">
          <CrmTopbar
            sectionTitle={sectionTitle}
            user={user}
            onLogout={onLogout}
          />

          <main className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-7">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
