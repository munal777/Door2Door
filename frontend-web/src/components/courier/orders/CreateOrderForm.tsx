import { useState } from "react";
import { orderService } from "@/services/orderService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import type { CreateOrderData } from "@/types/order";

interface CreateOrderFormProps {
  onSuccess?: () => void;
}

export default function CreateOrderForm({ onSuccess }: CreateOrderFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState<CreateOrderData>({
    service_type: "standard",
    sender_name: "",
    sender_phone: "",
    sender_email: "",
    sender_address: "",
    sender_city: "",
    sender_state: "",
    receiver_name: "",
    receiver_phone: "",
    receiver_email: "",
    receiver_address: "",
    receiver_city: "",
    receiver_state: "",
    package_type: "package",
    weight: 0,
    length: undefined,
    width: undefined,
    height: undefined,
    package_description: "",
    payment_method: "cod",
    payment_status: "pending",
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    const numericFields = ["weight", "length", "width", "height"];
    setFormData((prev) => ({
      ...prev,
      [name]: numericFields.includes(name)
        ? parseFloat(value) || undefined
        : value,
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setIsLoading(true);

    try {
      await orderService.createOrder(formData);
      setSuccess(true);

      // Reset form
      setFormData({
        service_type: "standard",
        sender_name: "",
        sender_phone: "",
        sender_email: "",
        sender_address: "",
        sender_city: "",
        sender_state: "",
        receiver_name: "",
        receiver_phone: "",
        receiver_email: "",
        receiver_address: "",
        receiver_city: "",
        receiver_state: "",
        package_type: "package",
        weight: 0,
        length: undefined,
        width: undefined,
        height: undefined,
        package_description: "",
        payment_method: "cod",
        payment_status: "pending",
      });

      if (onSuccess) {
        setTimeout(() => {
          onSuccess();
        }, 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="shadow-sm">
      <CardHeader className="space-y-2">
        <CardTitle>Create New Order</CardTitle>
        <CardDescription>
          Enter customer and package details for walk-in orders
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6 border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">
              Order created successfully!
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Service Type */}
          <div className="space-y-2">
            <Label htmlFor="service_type">Service Type</Label>
            <Select
              value={formData.service_type}
              onValueChange={(value) =>
                handleSelectChange("service_type", value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select service type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard</SelectItem>
                <SelectItem value="express">Express</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sender Information */}
          <div className="space-y-4 pt-4 border-t">
            <h3 className="text-lg font-semibold text-gray-900">
              Sender Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sender_name">Name *</Label>
                <Input
                  id="sender_name"
                  name="sender_name"
                  value={formData.sender_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sender_phone">Phone *</Label>
                <Input
                  id="sender_phone"
                  name="sender_phone"
                  value={formData.sender_phone}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="sender_email">Email</Label>
                <Input
                  id="sender_email"
                  name="sender_email"
                  type="email"
                  value={formData.sender_email}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="sender_address">Sender Address *</Label>
                <Textarea
                  id="sender_address"
                  name="sender_address"
                  value={formData.sender_address}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sender_city">City *</Label>
                <Input
                  id="sender_city"
                  name="sender_city"
                  value={formData.sender_city}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sender_state">State *</Label>
                <Input
                  id="sender_state"
                  name="sender_state"
                  value={formData.sender_state}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Receiver Information */}
          <div className="space-y-4 pt-4 border-t">
            <h3 className="text-lg font-semibold text-gray-900">
              Receiver Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="receiver_name">Name *</Label>
                <Input
                  id="receiver_name"
                  name="receiver_name"
                  value={formData.receiver_name}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="receiver_phone">Phone *</Label>
                <Input
                  id="receiver_phone"
                  name="receiver_phone"
                  value={formData.receiver_phone}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="receiver_email">Email</Label>
                <Input
                  id="receiver_email"
                  name="receiver_email"
                  type="email"
                  value={formData.receiver_email}
                  onChange={handleInputChange}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="receiver_address">Receiver Address *</Label>
                <Textarea
                  id="receiver_address"
                  name="receiver_address"
                  value={formData.receiver_address}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="receiver_city">City *</Label>
                <Input
                  id="receiver_city"
                  name="receiver_city"
                  value={formData.receiver_city}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="receiver_state">State *</Label>
                <Input
                  id="receiver_state"
                  name="receiver_state"
                  value={formData.receiver_state}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Package Information */}
          <div className="space-y-4 pt-4 border-t">
            <h3 className="text-lg font-semibold text-gray-900">
              Package Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="package_type">Package Type *</Label>
                <Select
                  value={formData.package_type}
                  onValueChange={(value) =>
                    handleSelectChange("package_type", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select package type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="document">Document</SelectItem>
                    <SelectItem value="package">Package</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg) *</Label>
                <Input
                  id="weight"
                  name="weight"
                  type="number"
                  step="0.01"
                  value={formData.weight}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="length">Length (cm)</Label>
                <Input
                  id="length"
                  name="length"
                  type="number"
                  step="0.01"
                  value={formData.length || ""}
                  onChange={handleInputChange}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="width">Width (cm)</Label>
                <Input
                  id="width"
                  name="width"
                  type="number"
                  step="0.01"
                  value={formData.width || ""}
                  onChange={handleInputChange}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Height (cm)</Label>
                <Input
                  id="height"
                  name="height"
                  type="number"
                  step="0.01"
                  value={formData.height || ""}
                  onChange={handleInputChange}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="package_description">Description</Label>
                <Textarea
                  id="package_description"
                  name="package_description"
                  value={formData.package_description}
                  onChange={handleInputChange}
                  placeholder="Brief description of package contents"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label htmlFor="payment_method">Payment Method</Label>
            <Select
              value={formData.payment_method}
              onValueChange={(value) =>
                handleSelectChange("payment_method", value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select payment method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cod">Cash on Delivery</SelectItem>
                <SelectItem value="esewa">eSewa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Order...
              </>
            ) : (
              "Create Order"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
