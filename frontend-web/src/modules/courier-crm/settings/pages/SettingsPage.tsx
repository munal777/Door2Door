import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground md:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage courier account preferences and operations configuration.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Billing Preferences</CardTitle>
            <CardDescription>
              Review invoices, payouts, and fee breakdowns.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/courier/billing">Open Billing</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Invitations</CardTitle>
            <CardDescription>
              Invite and manage courier staff access.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <Link to="/courier/invitations">Manage Invitations</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
