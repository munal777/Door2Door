import { useEffect } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { authService } from "@/services/authService";

export default function AdminLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication
    if (!authService.isAuthenticated()) {
      navigate("/admin/login");
      return;
    }

    // Get current user
    const currentUser = authService.getCurrentUser();
    if (
      !currentUser ||
      (currentUser.user_type !== "admin" &&
        currentUser.user_type !== "superadmin")
    ) {
      authService.logout();
      navigate("/admin/login");
      return;
    }
  }, [navigate]);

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
