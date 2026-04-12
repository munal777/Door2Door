import {
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  Mail,
  Receipt,
  Route,
  Settings,
  Users,
} from "lucide-react";
import type { NavigationGroup } from "@/components/shared/crm/navigationTypes";

export const courierNavigation: NavigationGroup[] = [
  {
    title: "Core",
    items: [
      {
        label: "Dashboard",
        icon: LayoutDashboard,
        to: "/courier/dashboard",
      },
    ],
  },
  {
    title: "Logistics",
    items: [
      {
        label: "Orders",
        icon: ClipboardList,
        children: [
          { label: "Order List", to: "/courier/orders" },
          { label: "Create Order", to: "/courier/orders/create" },
        ],
      },
      {
        label: "Shipments",
        icon: Route,
        children: [
          { label: "Shipment List", to: "/courier/shipments" },
          { label: "Create Shipment", to: "/courier/shipments/create" },
        ],
      },
    ],
  },
  {
    title: "Management",
    items: [
      {
        label: "Users",
        icon: Users,
        to: "/courier/users",
      },
      {
        label: "Settings",
        icon: Settings,
        to: "/courier/settings",
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Online Requests",
        icon: Bell,
        to: "/courier/order-requests",
      },
      {
        label: "Invitations",
        icon: Mail,
        to: "/courier/invitations",
      },
      {
        label: "Billing",
        icon: Receipt,
        to: "/courier/billing",
      },
      {
        label: "Analytics",
        icon: BarChart3,
        children: [
          { label: "Orders", to: "/courier/analytics/orders" },
          { label: "Revenue", to: "/courier/analytics/revenue" },
          { label: "Shipments", to: "/courier/analytics/shipments" },
        ],
      },
    ],
  },
];
