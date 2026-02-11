import { useState, useEffect } from "react";
import { invitationService } from "@/services/invitationService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Loader2,
  XCircle,
  Clock,
  CheckCircle,
  Ban,
  Mail,
  User,
} from "lucide-react";
import type { RiderInvitation, InvitationFilters } from "@/types/invitation";

interface InvitationListProps {
  onRefresh?: () => void;
}

const statusConfig = {
  pending: {
    color: "bg-yellow-100 text-yellow-800",
    icon: Clock,
  },
  accepted: {
    color: "bg-green-100 text-green-800",
    icon: CheckCircle,
  },
  expired: {
    color: "bg-gray-100 text-gray-800",
    icon: XCircle,
  },
  revoked: {
    color: "bg-red-100 text-red-800",
    icon: Ban,
  },
};

export default function InvitationList({ onRefresh }: InvitationListProps) {
  const [invitations, setInvitations] = useState<RiderInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [selectedInvitation, setSelectedInvitation] =
    useState<RiderInvitation | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const [filters, setFilters] = useState<InvitationFilters>({
    status: undefined,
  });

  const fetchInvitations = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await invitationService.getInvitations(filters);
      setInvitations(data.invitations);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch invitations",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, [filters.status]);

  const handleRevokeClick = (invitation: RiderInvitation) => {
    setSelectedInvitation(invitation);
    setRevokeDialogOpen(true);
  };

  const handleRevokeConfirm = async () => {
    if (!selectedInvitation) return;

    setIsRevoking(true);
    try {
      await invitationService.revokeInvitation(selectedInvitation.id);
      setRevokeDialogOpen(false);
      fetchInvitations(); // Refresh list
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to revoke invitation");
    } finally {
      setIsRevoking(false);
    }
  };

  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const isExpiringSoon = (expiresAt: string) => {
    const expiryDate = new Date(expiresAt);
    const today = new Date();
    const daysUntilExpiry = Math.ceil(
      (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
    return daysUntilExpiry <= 3 && daysUntilExpiry > 0;
  };

  if (error) {
    return (
      <div className="text-center py-10">
        <p className="text-red-600">{error}</p>
        <Button onClick={fetchInvitations} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Filters */}
        <div className="flex justify-between items-center">
          <Select
            value={filters.status || "all"}
            onValueChange={(value) =>
              setFilters({
                status: value === "all" ? undefined : (value as any),
              })
            }
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Invitations</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="revoked">Revoked</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={fetchInvitations} variant="outline" size="sm">
            Refresh
          </Button>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
          </div>
        ) : invitations.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <Mail className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No invitations found</p>
          </div>
        ) : (
          <div className="rounded-lg border shadow-sm bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Invited By</TableHead>
                  <TableHead>Sent Date</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((invitation) => {
                  const StatusIcon = statusConfig[invitation.status].icon;
                  return (
                    <TableRow key={invitation.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">
                            {invitation.rider_email}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={statusConfig[invitation.status].color}
                        >
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {formatStatus(invitation.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {invitation.invited_by_name}
                        </span>
                      </TableCell>
                      <TableCell>{formatDate(invitation.invited_at)}</TableCell>
                      <TableCell>
                        <div>
                          <p>{formatDate(invitation.expires_at)}</p>
                          {invitation.status === "pending" &&
                            isExpiringSoon(invitation.expires_at) && (
                              <p className="text-xs text-orange-600">
                                Expiring soon!
                              </p>
                            )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {invitation.status === "pending" && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleRevokeClick(invitation)}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Revoke
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Revoke Confirmation Dialog */}
      <AlertDialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke Invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to revoke the invitation for{" "}
              <strong>{selectedInvitation?.rider_name}</strong> (
              {selectedInvitation?.rider_email})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRevoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRevokeConfirm}
              disabled={isRevoking}
              className="bg-red-600 hover:bg-red-700"
            >
              {isRevoking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Revoking...
                </>
              ) : (
                "Revoke"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
