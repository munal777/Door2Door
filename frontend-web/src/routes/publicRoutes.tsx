import type { RouteObject } from "react-router-dom";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Home from "@/pages/Home";
import NotFound from "@/pages/NotFound";
import { OrderTrackingPage } from "@/pages/OrderTrackingPage";
import { QRTrackingPage } from "@/pages/QRTrackingPage";
import About from "@/pages/About";
import Services from "@/pages/Services";

// System Admin Pages
import SystemAdminLogin from "@/pages/system-admin/Login";

// Courier Pages
import CourierLogin from "@/pages/courier/Login";
import CourierRegistration from "@/pages/courier/Registration";

function GuestGuard() {
  const { isAuthenticated, user, isLoading } = useAuth();

  // Wait for auth to initialize
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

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
    path: "/about",
    element: <About />,
  },
  {
    path: "/services",
    element: <Services />,
  },
  {
    path: "/track",
    element: <OrderTrackingPage />,
  },
  {
    path: "/qr-track/:orderNumber",
    element: <QRTrackingPage />,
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
