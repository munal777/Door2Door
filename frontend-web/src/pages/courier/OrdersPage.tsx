import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus } from "lucide-react";
import CreateOrderForm from "@/components/courier/orders/CreateOrderForm";
import OrderList from "@/components/courier/orders/OrderList";
import OrderDetail from "@/components/courier/orders/OrderDetail";
import type { Order } from "@/types/order";

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState("list");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order);
    setShowDetailDialog(true);
  };

  const handleOrderCreated = () => {
    setActiveTab("list");
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
          <p className="text-gray-600 mt-2">Create and manage walk-in orders</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border shadow-sm">
          <TabsTrigger
            value="list"
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-colors"
          >
            All Orders
          </TabsTrigger>
          <TabsTrigger
            value="create"
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Order
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-8">
          <OrderList key={refreshTrigger} onViewOrder={handleViewOrder} />
        </TabsContent>

        <TabsContent value="create" className="mt-8">
          <div className="max-w-4xl mx-auto">
            <CreateOrderForm onSuccess={handleOrderCreated} />
          </div>
        </TabsContent>
      </Tabs>

      {selectedOrder && (
        <OrderDetail
          orderNumber={selectedOrder.order_number}
          open={showDetailDialog}
          onClose={() => {
            setShowDetailDialog(false);
            setSelectedOrder(null);
            setRefreshTrigger((prev) => prev + 1);
          }}
        />
      )}
    </div>
  );
}
