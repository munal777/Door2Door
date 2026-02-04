import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StatsCard from "@/components/admin/StatsCard";
import RecentActivities from "@/components/admin/RecentActivities";
import { authService } from "@/services/authService";
import {
  Users,
  Package,
  TrendingUp,
  Clock,
  Building2,
  UserCheck,
} from "lucide-react";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
  }, [navigate]);

  if (!user) {
    return null;
  }

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold mb-2">
          Welcome back, {user.first_name || "Administrator"}!
        </h2>
        <p className="text-muted-foreground">
          Here's what's happening with your platform today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Providers"
          value="24"
          icon={Building2}
          description="Registered courier providers"
          trend={{ value: "12% from last month", isPositive: true }}
        />
        <StatsCard
          title="Active Orders"
          value="156"
          icon={Package}
          description="Currently in delivery"
          trend={{ value: "8% from last week", isPositive: true }}
        />
        <StatsCard
          title="Total Users"
          value="1,284"
          icon={Users}
          description="Consumers and riders"
          trend={{ value: "23% from last month", isPositive: true }}
        />
        <StatsCard
          title="Pending Approvals"
          value="7"
          icon={Clock}
          description="Awaiting verification"
          trend={{ value: "3 new today", isPositive: false }}
        />
      </div>

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivities />

        {/* Additional Info Card */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-6 border">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <UserCheck className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-2">System Status</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  All systems are operational. Last backup completed
                  successfully.
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-green-700 font-medium">
                    All Systems Operational
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold mb-2">Platform Growth</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Your platform is experiencing steady growth across all
                  metrics.
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Orders</span>
                    <span className="font-medium text-green-600">+18%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Providers</span>
                    <span className="font-medium text-green-600">+12%</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Users</span>
                    <span className="font-medium text-green-600">+23%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
