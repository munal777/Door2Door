import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { riderService } from "@/services/riderService";
import type { RiderDetail } from "@/types/rider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Bike,
  Loader2,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react";

export default function CourierRiderDetailPage() {
  const navigate = useNavigate();
  const { riderId } = useParams();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [rider, setRider] = useState<RiderDetail | null>(null);

  useEffect(() => {
    const loadRiderDetail = async () => {
      if (!riderId) {
        navigate("/courier/riders");
        return;
      }

      try {
        setLoading(true);
        const detail = await riderService.getRiderDetail(Number(riderId));
        setRider(detail);
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Failed to load rider details",
          description:
            error instanceof Error ? error.message : "Unable to fetch rider",
        });
        navigate("/courier/riders");
      } finally {
        setLoading(false);
      }
    };

    loadRiderDetail();
  }, [riderId, navigate, toast]);

  const getAvailabilityBadge = (status: string) => {
    if (status === "available") {
      return (
        <Badge className="bg-emerald-100 text-emerald-700">Available</Badge>
      );
    }
    if (status === "busy") {
      return <Badge className="bg-amber-100 text-amber-700">Busy</Badge>;
    }
    return <Badge variant="secondary">{status}</Badge>;
  };

  const getOperationalBadge = (status: string) => {
    if (status === "active") {
      return <Badge className="bg-blue-100 text-blue-700">Active</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!rider) {
    return null;
  }

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/courier/riders")}
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Rider Details</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Rider ID: #{rider.id}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getOperationalBadge(rider.operational_status)}
          {getAvailabilityBadge(rider.availability_status)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserRound className="h-5 w-5" />
              Profile
            </CardTitle>
            <CardDescription>
              Primary rider identity and contact information.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground">Full Name</Label>
                <p className="font-medium mt-1">{rider.full_name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Company</Label>
                <p className="font-medium mt-1">{rider.company_name}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Email</Label>
                <p className="font-medium mt-1 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {rider.email}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Phone</Label>
                <p className="font-medium mt-1 flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  {rider.phone_number}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bike className="h-5 w-5" />
              Vehicle
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <Label className="text-muted-foreground">Type</Label>
              <p className="font-medium mt-1">{rider.vehicle_type}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Number</Label>
              <p className="font-medium mt-1">{rider.vehicle_number}</p>
            </div>
            {rider.vehicle_model && (
              <div>
                <Label className="text-muted-foreground">Model</Label>
                <p className="font-medium mt-1">{rider.vehicle_model}</p>
              </div>
            )}
            {rider.vehicle_color && (
              <div>
                <Label className="text-muted-foreground">Color</Label>
                <p className="font-medium mt-1">{rider.vehicle_color}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5" />
            Last Known Location
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rider.current_latitude && rider.current_longitude ? (
            <p className="text-sm">
              {rider.current_latitude}, {rider.current_longitude}
              {rider.last_location_update
                ? ` • Updated ${rider.last_location_update}`
                : ""}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Location data not available.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
