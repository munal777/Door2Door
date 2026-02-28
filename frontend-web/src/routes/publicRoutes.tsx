import type { RouteObject } from "react-router-dom";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";

// System Admin Pages
import SystemAdminLogin from "@/pages/system-admin/Login";

// Courier Pages
import CourierLogin from "@/pages/courier/Login";
import CourierRegistration from "@/pages/courier/Registration";

function GuestGuard() {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user) {
    const dashboardPath =
      user.user_type === "admin" || user.user_type === "superadmin"
        ? "/admin/dashboard"
        : "/courier/dashboard";
    return <Navigate to={dashboardPath} replace />;
  }

  return <Outlet />;
}

export const publicRoutes: RouteObject[] = [
  {
    path: "/",
    element: <Home />,
  },
  {
    element: <GuestGuard />,
    children: [
      {
        path: "/register-courier",
        element: <CourierRegistration />,
      },
      {
        path: "/courier/login",
        element: <CourierLogin />,
      },
      {
        path: "/admin/login",
        element: <SystemAdminLogin />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFound />,
  },
];
