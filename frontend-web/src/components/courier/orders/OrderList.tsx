import { useState, useEffect } from "react";
import { orderService } from "@/services/orderService";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Eye, Search } from "lucide-react";
import type { Order, OrderFilters } from "@/types/order";

interface OrderListProps {
  onViewOrder?: (order: Order) => void;
}

const statusColors: Record<string, string> = {
  confirmed:
    "bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors",
  picked_up:
    "bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 transition-colors",
  in_transit:
    "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors",
  out_for_delivery:
    "bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors",
  delivered:
    "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors",
  cancelled:
    "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors",
};

const paymentStatusColors: Record<string, string> = {
  pending:
    "bg-amber-50 text-amber-700 border border-amber-300 hover:bg-amber-100 transition-colors font-medium",
  paid: "bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 transition-colors font-medium",
};

export default function OrderList({ onViewOrder }: OrderListProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<OrderFilters>({
    search: "",
    status: "",
    payment_status: "",
  });

  const fetchOrders = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await orderService.getOrders(filters);
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch orders");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [filters.status, filters.payment_status]);

  const handleSearch = () => {
    fetchOrders();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NP", {
      style: "currency",
      currency: "NPR",
    }).format(amount);
  };

  const formatStatus = (status: string) => {
    return status
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  if (error) {
    return (
      <div className="text-center py-10 bg-white rounded-lg border shadow-sm">
        <p className="text-red-600 font-medium">{error}</p>
        <Button
          onClick={fetchOrders}
          className="mt-4 bg-blue-600 hover:bg-blue-700 text-white transition-colors"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-lg border shadow-sm">
        <div className="flex-1 flex gap-2">
          <Input
            placeholder="Search by order number, name, or phone..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
          />
          <Button
            onClick={handleSearch}
            size="icon"
            className="bg-blue-600 hover:bg-blue-700 text-white transition-colors"
          >
            <Search className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex gap-2">
          <Select
            value={filters.status || "all"}
            onValueChange={(value) =>
              setFilters({ ...filters, status: value === "all" ? "" : value })
            }
          >
            <SelectTrigger className="w-45 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="picked_up">Picked Up</SelectItem>
              <SelectItem value="in_transit">In Transit</SelectItem>
              <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.payment_status || "all"}
            onValueChange={(value) =>
              setFilters({
                ...filters,
                payment_status: value === "all" ? "" : value,
              })
            }
          >
            <SelectTrigger className="w-45 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
              <SelectValue placeholder="Payment status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center items-center py-10 bg-white rounded-lg border shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-10 text-gray-500 bg-white rounded-lg border shadow-sm">
          <p className="text-lg font-medium">No orders found</p>
          <p className="text-sm mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="rounded-lg border shadow-sm bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="font-semibold text-gray-700">
                  Order Number
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Service
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Sender
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Receiver
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Payment
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Amount
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Created At
                </TableHead>
                <TableHead className="font-semibold text-gray-700">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow
                  key={order.id}
                  className="hover:bg-blue-50/50 transition-colors cursor-pointer border-b border-gray-100"
                >
                  <TableCell className="font-medium text-gray-900">
                    {order.order_number}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      {formatStatus(order.service_type)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">
                        {order.sender_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {order.sender_phone}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">
                        {order.receiver_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {order.receiver_phone}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[order.status]}>
                      {formatStatus(order.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={paymentStatusColors[order.payment_status]}
                    >
                      {formatStatus(order.payment_status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-gray-900">
                    {formatCurrency(order.total_price)}
                  </TableCell>
                  <TableCell className="text-gray-600">
                    {new Date(order.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onViewOrder && onViewOrder(order)}
                      className="hover:bg-blue-100 hover:text-blue-700 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
