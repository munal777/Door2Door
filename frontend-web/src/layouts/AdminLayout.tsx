import { useEffect } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated) {
      navigate("/admin/login");
      return;
    }

    // Check if user has admin privileges
    if (
      !user ||
      (user.user_type !== "admin" && user.user_type !== "superadmin")
    ) {
      logout();
      navigate("/admin/login");
      return;
    }
  }, [navigate, isAuthenticated, user, logout]);

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
}
