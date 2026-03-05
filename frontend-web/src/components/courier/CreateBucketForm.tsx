import React, { useState } from "react";
import { X, Plus, Trash2, MapPin } from "lucide-react";
import { bucketService } from "../../services/bucketService";
import type { CreateBucketData } from "../../types/bucket";

interface CreateBucketFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

interface Stop {
  city_name: string;
  stop_order: number;
}

export const CreateBucketForm: React.FC<CreateBucketFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const [originCity, setOriginCity] = useState("");
  const [stops, setStops] = useState<Stop[]>([]);
  const [newStopCity, setNewStopCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addStop = () => {
    if (!newStopCity.trim()) return;

    const newStop: Stop = {
      city_name: newStopCity.trim(),
      stop_order: stops.length + 1,
    };

    setStops([...stops, newStop]);
    setNewStopCity("");
  };

  const removeStop = (index: number) => {
    const updatedStops = stops.filter((_, i) => i !== index);
    // Reorder
    const reordered = updatedStops.map((stop, i) => ({
      ...stop,
      stop_order: i + 1,
    }));
    setStops(reordered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!originCity.trim()) {
      setError("Origin city is required");
      return;
    }

    if (stops.length === 0) {
      setError("At least one delivery city is required");
      return;
    }

    setLoading(true);

    try {
      const bucketData: CreateBucketData = {
        origin_city: originCity.trim(),
        stops: stops,
      };

      await bucketService.createBucket(bucketData);
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Failed to create bucket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Create Transport Bucket
            </h2>
            <p className="text-blue-100 text-sm mt-1">
              Set up a new delivery route
            </p>
          </div>
          <button
            onClick={onCancel}
            className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>
        <div className="max-h-[calc(90vh-80px)] overflow-y-auto">
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {/* Origin City */}
            <div className="bg-blue-50 rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="text-blue-600" size={20} />
                <h3 className="text-lg font-semibold text-gray-800">
                  Pickup/Origin Location
                </h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Origin City <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="e.g., Kathmandu"
                />
                <p className="text-xs text-gray-600 mt-2 flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                  Where the bucket/transport starts from
                </p>
              </div>
            </div>

            {/* Delivery Cities */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-700">
                Delivery Cities <span className="text-red-500">*</span>
              </h3>
              <p className="text-sm text-gray-600">
                Add cities in the order of delivery. The bucket will follow this
                route.
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newStopCity}
                  onChange={(e) => setNewStopCity(e.target.value)}
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addStop())
                  }
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Add delivery city"
                />
                <button
                  type="button"
                  onClick={addStop}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
                >
                  <Plus size={18} />
                  Add City
                </button>
              </div>

              {stops.length > 0 && (
                <div className="bg-white rounded-lg border-2 border-green-200 p-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="bg-green-600 text-white px-2 py-0.5 rounded text-xs">
                      {stops.length}
                    </span>
                    Delivery Route (in order):
                  </p>
                  <ul className="space-y-2">
                    {stops.map((stop, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between bg-gradient-to-r from-green-50 to-white px-4 py-3 rounded-lg border border-green-200 hover:border-green-300 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="bg-green-600 text-white font-bold w-7 h-7 rounded-full flex items-center justify-center text-sm">
                            {stop.stop_order}
                          </span>
                          <span className="font-medium text-gray-800">
                            {stop.city_name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeStop(index)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-6">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="px-8 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 font-medium transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all font-medium"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
                    Creating...
                  </span>
                ) : (
                  "Create Bucket"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
