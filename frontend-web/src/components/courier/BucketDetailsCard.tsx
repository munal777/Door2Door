import React from "react";
import {
  MapPin,
  Package,
  Clock,
  User,
  CheckCircle2,
  Truck,
  Navigation,
} from "lucide-react";
import type { TransportBucket } from "../../types/bucket";

interface BucketDetailsCardProps {
  bucket: TransportBucket;
}

const ACTION_LABELS: Record<
  string,
  { label: string; icon: React.ReactNode; color: string }
> = {
  departed_origin: {
    label: "Departed from Origin",
    icon: <Truck size={16} />,
    color: "text-blue-600",
  },
  arrived_transit: {
    label: "Arrived at Transit Hub",
    icon: <MapPin size={16} />,
    color: "text-purple-600",
  },
  departed_transit: {
    label: "Departed from Transit Hub",
    icon: <Navigation size={16} />,
    color: "text-indigo-600",
  },
  arrived_destination: {
    label: "Arrived at Destination",
    icon: <CheckCircle2 size={16} />,
    color: "text-green-600",
  },
  partial_unload: {
    label: "Partial Unload",
    icon: <Package size={16} />,
    color: "text-orange-600",
  },
};

export const BucketDetailsCard: React.FC<BucketDetailsCardProps> = ({
  bucket,
}) => {
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getActionInfo = (action: string) => {
    return (
      ACTION_LABELS[action] || {
        label: action,
        icon: <MapPin size={16} />,
        color: "text-gray-600",
      }
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4">
        <h2 className="text-2xl font-bold">{bucket.bucket_number}</h2>
        <div className="flex items-center gap-4 mt-2 text-blue-100">
          <div className="flex items-center gap-1">
            <MapPin size={16} />
            <span className="text-sm">
              {bucket.origin_city} → {bucket.destination_city}
            </span>
          </div>
          {bucket.total_orders !== undefined && (
            <div className="flex items-center gap-1">
              <Package size={16} />
              <span className="text-sm">{bucket.total_orders} Orders</span>
            </div>
          )}
          {bucket.closed_at && (
            <span className="text-sm bg-green-500 px-2 py-1 rounded">
              Closed
            </span>
          )}
        </div>
      </div>

      {/* Bucket Info */}
      <div className="px-6 py-4 border-b bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bucket.vehicle_number && (
            <div>
              <p className="text-sm text-gray-600">Vehicle Number</p>
              <p className="font-semibold">{bucket.vehicle_number}</p>
            </div>
          )}
          {bucket.driver_name && (
            <div>
              <p className="text-sm text-gray-600">Driver Name</p>
              <p className="font-semibold">{bucket.driver_name}</p>
            </div>
          )}
          {bucket.driver_phone && (
            <div>
              <p className="text-sm text-gray-600">Driver Phone</p>
              <p className="font-semibold">{bucket.driver_phone}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
          <User size={14} />
          <span>Created by {bucket.created_by?.user?.name || "Unknown"}</span>
          <span className="text-gray-400">•</span>
          <Clock size={14} />
          <span>{formatDateTime(bucket.created_at)}</span>
        </div>
      </div>

      {/* Transit Stops */}
      {bucket.stops && bucket.stops.length > 0 && (
        <div className="px-6 py-4 border-b">
          <h3 className="font-semibold text-gray-800 mb-3">Transit Stops</h3>
          <div className="flex flex-wrap gap-2">
            {bucket.stops.map((stop) => (
              <div
                key={stop.id}
                className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm"
              >
                <span className="font-semibold">{stop.stop_order}.</span>
                <span>{stop.city_name}</span>
                <span className="text-xs bg-blue-200 px-2 py-0.5 rounded-full">
                  {stop.orders_count} orders
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tracking History */}
      {bucket.tracking_history && bucket.tracking_history.length > 0 && (
        <div className="px-6 py-4">
          <h3 className="font-semibold text-gray-800 mb-4">Tracking History</h3>
          <div className="space-y-4">
            {bucket.tracking_history.map((tracking, index) => {
              const actionInfo = getActionInfo(tracking.action);
              return (
                <div key={tracking.id} className="flex gap-4">
                  {/* Timeline */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`p-2 rounded-full bg-white border-2 ${
                        index === 0 ? "border-blue-500" : "border-gray-300"
                      }`}
                    >
                      <div className={actionInfo.color}>{actionInfo.icon}</div>
                    </div>
                    {index < bucket.tracking_history!.length - 1 && (
                      <div className="w-0.5 h-full bg-gray-200 my-1"></div>
                    )}
                  </div>

                  {/* Event Details */}
                  <div className="flex-1 pb-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className={`font-semibold ${actionInfo.color}`}>
                          {actionInfo.label}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          <MapPin size={14} className="inline mr-1" />
                          {tracking.location_city}
                        </p>
                        {tracking.bucket_stop && (
                          <p className="text-sm text-gray-600">
                            Stop: {tracking.bucket_stop.city_name}
                          </p>
                        )}
                        <p className="text-sm text-gray-500 mt-1">
                          {tracking.orders_updated_count} order
                          {tracking.orders_updated_count !== 1 ? "s" : ""}{" "}
                          updated
                        </p>
                        {tracking.notes && (
                          <p className="text-sm text-gray-600 mt-1 italic">
                            {tracking.notes}
                          </p>
                        )}
                      </div>
                      <div className="text-right text-sm text-gray-500">
                        <p>{formatDateTime(tracking.created_at)}</p>
                        <p className="text-xs mt-1">
                          by {tracking.scanned_by?.user?.name}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders List */}
      {bucket.orders && bucket.orders.length > 0 && (
        <div className="px-6 py-4 border-t">
          <h3 className="font-semibold text-gray-800 mb-4">
            Orders in Bucket ({bucket.orders.length})
          </h3>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="text-left py-2 px-3">Order #</th>
                  <th className="text-left py-2 px-3">Receiver</th>
                  <th className="text-left py-2 px-3">Destination</th>
                  <th className="text-left py-2 px-3">Package Type</th>
                  <th className="text-left py-2 px-3">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {bucket.orders.map((bucketOrder) => (
                  <tr key={bucketOrder.id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 font-mono text-xs">
                      {bucketOrder.order_number}
                    </td>
                    <td className="py-2 px-3">{bucketOrder.receiver_name}</td>
                    <td className="py-2 px-3">{bucketOrder.receiver_city}</td>
                    <td className="py-2 px-3">
                      <span className="inline-block px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-800">
                        {bucketOrder.package_type}
                      </span>
                    </td>
                    <td className="py-2 px-3">{bucketOrder.weight} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
