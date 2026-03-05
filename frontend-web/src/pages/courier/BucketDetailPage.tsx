import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, MapPin, Lock, RefreshCw } from "lucide-react";
import { bucketService } from "../../services/bucketService";
import { BucketDetailsCard } from "../../components/courier/BucketDetailsCard";
import { AddOrdersToBucketForm } from "../../components/courier/AddOrdersToBucketForm";
import { RecordTrackingEventForm } from "../../components/courier/RecordTrackingEventForm";
import type { TransportBucket } from "../../types/bucket";

export const BucketDetailPage: React.FC = () => {
  const { bucketNumber } = useParams<{ bucketNumber: string }>();
  const navigate = useNavigate();

  const [bucket, setBucket] = useState<TransportBucket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddOrders, setShowAddOrders] = useState(false);
  const [showRecordTracking, setShowRecordTracking] = useState(false);
  const [closingBucket, setClosingBucket] = useState(false);

  const loadBucketDetails = async () => {
    if (!bucketNumber) return;

    setLoading(true);
    setError(null);
    try {
      const data = await bucketService.getBucketDetail(bucketNumber);
      setBucket(data);
    } catch (err: any) {
      setError(err.message || "Failed to load bucket details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBucketDetails();
  }, [bucketNumber]);

  const handleAddOrdersSuccess = () => {
    setShowAddOrders(false);
    loadBucketDetails();
  };

  const handleTrackingSuccess = () => {
    setShowRecordTracking(false);
    loadBucketDetails();
  };

  const handleCloseBucket = async () => {
    if (!bucketNumber || !bucket) return;

    if (
      !window.confirm(
        "Are you sure you want to close this bucket? This action cannot be undone.",
      )
    ) {
      return;
    }

    setClosingBucket(true);
    try {
      await bucketService.closeBucket(bucketNumber);
      loadBucketDetails();
    } catch (err: any) {
      alert(err.message || "Failed to close bucket");
    } finally {
      setClosingBucket(false);
    }
  };

  const getCurrentLocation = () => {
    if (!bucket?.tracking_history || bucket.tracking_history.length === 0) {
      return bucket?.origin_city || "";
    }
    return bucket.tracking_history[0].location_city;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate("/courier/buckets")}
                className="p-3 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft size={24} className="text-gray-700" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                  {bucket ? bucket.bucket_number : "Loading..."}
                </h1>
                <p className="text-gray-600 mt-1">
                  Transport Bucket Management
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4 md:mt-0">
              <button
                onClick={loadBucketDetails}
                disabled={loading}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2 disabled:opacity-50 font-medium transition-all"
              >
                <RefreshCw
                  size={18}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-6 py-4 rounded-lg mb-6 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Error:</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && !bucket && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading bucket details...</p>
          </div>
        )}

        {/* Bucket Details */}
        {bucket && (
          <>
            {/* Action Buttons */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <h3 className="font-semibold text-gray-800 mb-4">
                Quick Actions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => setShowAddOrders(true)}
                  disabled={!!bucket.closed_at}
                  className="px-6 py-4 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <Plus size={20} />
                  Add Orders
                </button>

                <button
                  onClick={() => setShowRecordTracking(true)}
                  disabled={!!bucket.closed_at}
                  className="px-6 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <MapPin size={20} />
                  Record Tracking
                </button>

                <button
                  onClick={handleCloseBucket}
                  disabled={!!bucket.closed_at || closingBucket}
                  className="px-6 py-4 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <Lock size={20} />
                  {closingBucket
                    ? "Closing..."
                    : bucket.closed_at
                      ? "Bucket Closed"
                      : "Close Bucket"}
                </button>
              </div>
            </div>

            {/* Bucket Details Card */}
            <BucketDetailsCard bucket={bucket} />
          </>
        )}

        {/* Add Orders Modal */}
        {showAddOrders && bucketNumber && (
          <AddOrdersToBucketForm
            bucketNumber={bucketNumber}
            onSuccess={handleAddOrdersSuccess}
            onCancel={() => setShowAddOrders(false)}
          />
        )}

        {/* Record Tracking Event Modal */}
        {showRecordTracking && bucketNumber && (
          <RecordTrackingEventForm
            bucketNumber={bucketNumber}
            currentLocation={getCurrentLocation()}
            stops={bucket?.stops}
            onSuccess={handleTrackingSuccess}
            onCancel={() => setShowRecordTracking(false)}
          />
        )}
      </div>
    </div>
  );
};
