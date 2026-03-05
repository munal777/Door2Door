import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Filter,
  Package,
  MapPin,
  Truck,
  Eye,
  Lock,
  Unlock,
} from "lucide-react";
import { bucketService } from "../../services/bucketService";
import { CreateBucketForm } from "../../components/courier/CreateBucketForm";
import type { TransportBucket, BucketFilters } from "../../types/bucket";
import { useNavigate } from "react-router-dom";

export const BucketsPage: React.FC = () => {
  const navigate = useNavigate();
  const [buckets, setBuckets] = useState<TransportBucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [filters, setFilters] = useState<BucketFilters>({
    status: undefined,
    search: "",
  });

  const loadBuckets = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bucketService.getBuckets(filters);
      setBuckets(data);
    } catch (err: any) {
      setError(err.message || "Failed to load buckets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuckets();
  }, [filters]);

  const handleCreateSuccess = () => {
    setShowCreateForm(false);
    loadBuckets();
  };

  const handleFilterChange = (key: keyof BucketFilters, value: any) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <Truck className="text-blue-600" size={32} />
                </div>
                Transport Buckets
              </h1>
              <p className="text-gray-600 mt-2">
                Manage transport buckets and track deliveries
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="mt-4 md:mt-0 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all flex items-center gap-2 font-medium"
            >
              <Plus size={20} />
              Create New Bucket
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="text-gray-600" size={20} />
            <h3 className="font-semibold text-gray-800">Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="text"
                placeholder="Search bucket number, city..."
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            <select
              value={filters.status || ""}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>

            <button
              onClick={loadBuckets}
              className="px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center justify-center gap-2 font-medium transition-all"
            >
              <Filter size={18} />
              Apply Filters
            </button>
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
        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading buckets...</p>
          </div>
        )}

        {/* Buckets List */}
        {!loading && buckets.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {buckets.map((bucket) => (
              <div
                key={bucket.id}
                className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden border-2 border-transparent hover:border-blue-300"
                onClick={() =>
                  navigate(`/courier/buckets/${bucket.bucket_number}`)
                }
              >
                {/* Card Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">
                        {bucket.bucket_number}
                      </h3>
                      <p className="text-xs text-blue-100 mt-0.5">
                        Transport Bucket
                      </p>
                    </div>
                    {bucket.closed_at ? (
                      <div className="bg-green-500 bg-opacity-30 p-2 rounded-lg">
                        <Lock size={20} className="text-green-200" />
                      </div>
                    ) : (
                      <div className="bg-yellow-500 bg-opacity-30 p-2 rounded-lg">
                        <Unlock size={20} className="text-yellow-200" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5">
                  {/* Route */}
                  <div className="flex items-center gap-2 text-sm mb-4 bg-blue-50 p-3 rounded-lg">
                    <MapPin size={18} className="text-blue-600 flex-shrink-0" />
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-gray-800 truncate">
                        {bucket.origin_city}
                      </span>
                      <span className="text-blue-600">→</span>
                      <span className="font-semibold text-gray-800 truncate">
                        {bucket.destination_city}
                      </span>
                    </div>
                  </div>

                  {/* Vehicle Info */}
                  {bucket.vehicle_number && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3 bg-gray-50 p-2 rounded-lg">
                      <Truck size={16} className="text-gray-600" />
                      <span className="font-medium">
                        {bucket.vehicle_number}
                      </span>
                    </div>
                  )}

                  {/* Orders Count */}
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-4 bg-purple-50 p-2 rounded-lg">
                    <Package size={16} className="text-purple-600" />
                    <span className="font-medium">
                      {bucket.total_orders || 0} Orders
                    </span>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center justify-between pt-3 border-t-2">
                    <span
                      className={`px-4 py-1.5 rounded-full text-xs font-bold shadow-sm ${
                        bucket.closed_at
                          ? "bg-green-100 text-green-700 border-2 border-green-300"
                          : "bg-blue-100 text-blue-700 border-2 border-blue-300"
                      }`}
                    >
                      {bucket.closed_at ? "Closed" : "Active"}
                    </span>
                    <button className="text-blue-600 hover:text-blue-700 text-sm font-semibold flex items-center gap-1 hover:gap-2 transition-all">
                      <Eye size={16} />
                      View
                    </button>
                  </div>

                  {/* Created Info */}
                  <div className="text-xs text-gray-500 mt-3 pt-3 border-t">
                    📅 {formatDateTime(bucket.created_at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && buckets.length === 0 && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <div className="bg-blue-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package size={48} className="text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              No Buckets Found
            </h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              {filters.search || filters.status
                ? "No buckets match your search criteria. Try adjusting your filters."
                : "Get started by creating your first transport bucket."}
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all inline-flex items-center gap-2 font-medium"
            >
              <Plus size={20} />
              Create New Bucket
            </button>
          </div>
        )}

        {/* Create Form Modal */}
        {showCreateForm && (
          <CreateBucketForm
            onSuccess={handleCreateSuccess}
            onCancel={() => setShowCreateForm(false)}
          />
        )}
      </div>
    </div>
  );
};
