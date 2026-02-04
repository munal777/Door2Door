import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";

interface Activity {
  id: string;
  title: string;
  description: string;
  time: string;
  status: "pending" | "approved" | "rejected" | "info";
}

interface RecentActivitiesProps {
  activities?: Activity[];
}

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  info: "bg-blue-100 text-blue-800 border-blue-200",
};

export default function RecentActivities({
  activities = [],
}: RecentActivitiesProps) {
  // Sample data if no activities provided
  const defaultActivities: Activity[] = [
    {
      id: "1",
      title: "New Courier Registration",
      description: "ABC Courier Services submitted registration",
      time: "2 hours ago",
      status: "pending",
    },
    {
      id: "2",
      title: "Provider Approved",
      description: "XYZ Logistics has been approved",
      time: "5 hours ago",
      status: "approved",
    },
    {
      id: "3",
      title: "Document Verification",
      description: "Fast Delivery Co. documents under review",
      time: "1 day ago",
      status: "info",
    },
  ];

  const displayActivities =
    activities.length > 0 ? activities : defaultActivities;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activities</CardTitle>
        <CardDescription>Latest updates and registrations</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {displayActivities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-start space-x-4 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium leading-none">
                  {activity.title}
                </p>
                <p className="text-sm text-muted-foreground">
                  {activity.description}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {activity.time}
                  </span>
                </div>
              </div>
              <Badge
                variant="outline"
                className={statusColors[activity.status]}
              >
                {activity.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
