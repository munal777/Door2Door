import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminService } from "@/services/adminService";
import type { CourierRider } from "@/types/admin";
import { useAuth } from "@/hooks/useAuth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Eye,
  Filter,
  Loader2,
  UserCheck,
  CheckCircle,
  Clock,
  Building2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CourierRiders() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAuthenticated, logout } = useAuth();
  const [riders, setRiders] = useState<CourierRider[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated) {
      navigate("/admin/login");
      return;
    }

    if (
      !user ||
      (user.user_type !== "admin" && user.user_type !== "superadmin")
    ) {
      logout();
      navigate("/admin/login");
      return;
    }

    loadRiders();
  }, [navigate, statusFilter, isAuthenticated, user, logout]);

  const loadRiders = async () => {
    try {
      setLoading(true);
      const filters = statusFilter === "all" ? {} : { status: statusFilter };
      const response = await adminService.getCourierRiders(filters);

      if (response.IsSuccess) {
        setRiders(response.Result);
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: response.ErrorMessage || "Failed to load riders",
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.ErrorMessage || "Failed to load riders",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<
      string,
      { label: string; variant: any; className: string }
    > = {
      under_review: {
        label: "Under Review",
        variant: "secondary",
        className:
          "bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200",
      },
      pending_documents: {
        label: "Pending Documents",
        variant: "outline",
        className:
          "bg-orange-50 text-orange-600 hover:bg-orange-50 border-orange-300",
      },
      active: {
        label: "Active",
        variant: "default",
        className:
          "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200",
      },
      suspended: {
        label: "Suspended",
        variant: "destructive",
        className: "bg-red-100 text-red-700 hover:bg-red-100 border-red-200",
      },
      inactive: {
        label: "Inactive",
        variant: "secondary",
        className:
          "bg-slate-100 text-slate-600 hover:bg-slate-100 border-slate-200",
      },
    };

    const statusInfo = statusMap[status] || {
      label: status,
      variant: "secondary",
      className:
        "bg-slate-100 text-slate-600 hover:bg-slate-100 border-slate-200",
    };

    return (
      <Badge variant={statusInfo.variant} className={statusInfo.className}>
        {statusInfo.label}
      </Badge>
    );
  };

  const getVerificationBadge = (isVerified: boolean) => {
    return isVerified ? (
      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200">
        <CheckCircle className="h-3 w-3 mr-1" />
        Verified
      </Badge>
    ) : (
      <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100 border-slate-200">
        <Clock className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Courier Riders</h1>
          <p className="text-muted-foreground mt-1">
            Manage and review courier rider registrations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <UserCheck className="h-6 w-6 text-primary" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Riders</CardDescription>
            <CardTitle className="text-2xl">{riders.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Riders</CardDescription>
            <CardTitle className="text-2xl">
              {riders.filter((r) => r.operational_status === "active").length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Under Review</CardDescription>
            <CardTitle className="text-2xl">
              {
                riders.filter((r) => r.operational_status === "under_review")
                  .length
              }
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Verified Riders</CardDescription>
            <CardTitle className="text-2xl">
              {riders.filter((r) => r.is_verified).length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters and Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Riders</CardTitle>
              <CardDescription>
                View and manage courier rider accounts
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="under_review">Under Review</SelectItem>
                  <SelectItem value="pending_documents">
                    Pending Documents
                  </SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : riders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <UserCheck className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No riders found</p>
              <p className="text-sm text-muted-foreground">
                {statusFilter === "all"
                  ? "There are no rider registrations yet."
                  : "No riders match the selected filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rider Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {riders.map((rider) => (
                    <TableRow key={rider.id}>
                      <TableCell className="font-medium">
                        {rider.user_details.full_name}
                      </TableCell>
                      <TableCell>{rider.user_details.email}</TableCell>
                      <TableCell>{rider.user_details.phone_number}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          {rider.company_details.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">
                            {rider.vehicle_type}
                          </div>
                          <div className="text-muted-foreground">
                            {rider.vehicle_number}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(rider.operational_status)}
                      </TableCell>
                      <TableCell>
                        {getVerificationBadge(rider.is_verified)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/admin/riders/${rider.id}`)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
