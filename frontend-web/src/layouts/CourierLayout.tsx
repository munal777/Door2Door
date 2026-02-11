import { useEffect } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import CourierSidebar from "@/components/courier/CourierSidebar";
import { useAuth } from "@/hooks/useAuth";

export default function CourierLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated) {
      navigate("/courier/login");
      return;
    }

    // Check if user has courier privileges
    if (!user || user.user_type !== "courier_staff") {
      logout();
      navigate("/courier/login");
      return;
    }
  }, [navigate, isAuthenticated, user, logout]);

  // Don't render until auth check is complete
  if (!isAuthenticated || !user || user.user_type !== "courier_staff") {
    return null;
  }

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Sidebar */}
      <CourierSidebar />

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-6 md:p-8">
        <Outlet />
      </div>
    </div>
  );
}
