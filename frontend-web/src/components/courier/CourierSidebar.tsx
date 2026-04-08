import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Bell,
  Mail,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Truck,
  Archive,
  Bike,
  Receipt,
  BarChart3,
  DollarSign,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface SubItem {
  title: string;
  path: string;
  icon: any;
}

interface SidebarItem {
  title: string;
  icon: any;
  path?: string;
  badge?: number;
  subItems?: SubItem[];
}

export default function CourierSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  const sidebarItems: SidebarItem[] = [
    {
      title: "Dashboard",
      icon: LayoutDashboard,
      path: "/courier/dashboard",
    },
    {
      title: "Analytics",
      icon: BarChart3,
      subItems: [
        {
          title: "Orders",
          path: "/courier/analytics/orders",
          icon: Package,
        },
        {
          title: "Revenue",
          path: "/courier/analytics/revenue",
          icon: DollarSign,
        },
        {
          title: "Shipments",
          path: "/courier/analytics/shipments",
          icon: Truck,
        },
        {
          title: "Performance",
          path: "/courier/analytics/performance",
          icon: Target,
        },
      ],
    },
    {
      title: "Orders",
      icon: Package,
      path: "/courier/orders",
    },
    {
      title: "Online Requests",
      icon: Bell,
      path: "/courier/order-requests",
    },
    {
      title: "Riders",
      icon: Bike,
      path: "/courier/riders",
    },
    {
      title: "Shipping Batches",
      icon: Archive,
      path: "/courier/batches",
    },
    {
      title: "Invitations",
      icon: Mail,
      path: "/courier/invitations",
    },
    {
      title: "Billing",
      icon: Receipt,
      path: "/courier/billing",
    },
    {
      title: "Settings",
      icon: Settings,
      path: "/courier/settings",
    },
  ];

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <div
      className={cn(
        "relative flex flex-col h-screen bg-slate-900 text-white transition-all duration-300",
        collapsed ? "w-20" : "w-64",
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <Truck className="h-8 w-8 text-blue-500" />
            <div>
              <h1 className="text-lg font-bold">Courier CRM</h1>
              <p className="text-xs text-slate-400">Door2Door</p>
            </div>
          </div>
        )}
        {collapsed && <Truck className="h-8 w-8 text-blue-500 mx-auto" />}
      </div>

      {/* Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute -right-3 top-20 z-50 h-6 w-6 rounded-full border border-slate-700 bg-slate-900 hover:bg-slate-800"
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </Button>

      {/* Navigation Items */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.path
            ? location.pathname === item.path ||
              location.pathname.startsWith(item.path + "/")
            : false;

          const isAnalyticsSection =
            item.subItems &&
            item.subItems.some(
              (sub) =>
                location.pathname === sub.path ||
                location.pathname.startsWith(sub.path + "/"),
            );

          // Item with subitems (Analytics)
          if (item.subItems) {
            return (
              <div key={item.title} className="space-y-1">
                <button
                  onClick={() => !collapsed && setAnalyticsOpen(!analyticsOpen)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                    isAnalyticsSection
                      ? "bg-slate-800 text-white"
                      : "hover:bg-slate-800 text-slate-300 hover:text-white",
                    collapsed && "justify-center px-2",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left text-sm font-medium">
                        {item.title}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform",
                          analyticsOpen && "rotate-180",
                        )}
                      />
                    </>
                  )}
                </button>

                {/* Sub-items */}
                {!collapsed && analyticsOpen && (
                  <div className="ml-4 space-y-1 pl-4 border-l-2 border-slate-700">
                    {item.subItems.map((subItem) => {
                      const SubIcon = subItem.icon;
                      const isSubActive =
                        location.pathname === subItem.path ||
                        location.pathname.startsWith(subItem.path + "/");

                      return (
                        <button
                          key={subItem.path}
                          onClick={() => navigate(subItem.path)}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm",
                            isSubActive
                              ? "bg-blue-600 text-white"
                              : "hover:bg-slate-800 text-slate-300 hover:text-white",
                          )}
                        >
                          <SubIcon className="h-4 w-4 shrink-0" />
                          <span className="text-left">{subItem.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // Regular item without subitems
          return (
            <button
              key={item.path}
              onClick={() => item.path && navigate(item.path)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                isActive
                  ? "bg-blue-600 text-white"
                  : "hover:bg-slate-800 text-slate-300 hover:text-white",
                collapsed && "justify-center px-2",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && (
                <span className="flex-1 text-left text-sm font-medium">
                  {item.title}
                </span>
              )}
              {!collapsed && item.badge && (
                <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-slate-800">
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn(
            "w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800",
            collapsed && "justify-center px-2",
          )}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!collapsed && <span className="ml-3">Logout</span>}
        </Button>
      </div>
    </div>
  );
}
