import { Bell, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { User } from "@/types/auth";

interface CrmTopbarProps {
  sectionTitle: string;
  user: User | null;
  onLogout: () => void;
}

function getInitials(user: User | null) {
  if (!user) {
    return "NA";
  }

  const first = user.first_name?.charAt(0) ?? "";
  const last = user.last_name?.charAt(0) ?? "";
  const initials = `${first}${last}`.trim();

  return initials || "NA";
}

export default function CrmTopbar({
  sectionTitle,
  user,
  onLogout,
}: CrmTopbarProps) {
  const fullName = user
    ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
    : "Team Member";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-white/85 px-4 py-3 backdrop-blur-md md:px-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
            Courier CRM
          </p>
          <h1 className="text-lg font-semibold text-foreground">
            {sectionTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
          >
            <Bell className="h-4 w-4" />
          </Button>

          <div className="hidden text-right md:block">
            <p className="text-sm font-medium text-foreground">{fullName}</p>
            <p className="text-xs text-muted-foreground">
              {user?.user_type ?? "user"}
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-secondary text-xs font-semibold text-secondary-foreground">
            {getInitials(user)}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onLogout}
            className="gap-1.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
