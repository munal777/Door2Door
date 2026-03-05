import React, { useState } from "react";
import { X, Plus, Trash2, Package } from "lucide-react";
import { bucketService } from "../../services/bucketService";

interface AddOrdersToBucketFormProps {
  bucketNumber: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const AddOrdersToBucketForm: React.FC<AddOrdersToBucketFormProps> = ({
  bucketNumber,
  onSuccess,
  onCancel,
}) => {
  const [orderNumbers, setOrderNumbers] = useState<string[]>([]);
  const [newOrderNumber, setNewOrderNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addOrderNumber = () => {
    const trimmed = newOrderNumber.trim();
    if (!trimmed) return;

    if (orderNumbers.includes(trimmed)) {
      setError("This order number is already added");
      return;
    }

    setOrderNumbers([...orderNumbers, trimmed]);
    setNewOrderNumber("");
    setError(null);
  };

  const removeOrderNumber = (index: number) => {
    setOrderNumbers(orderNumbers.filter((_, i) => i !== index));
  };

  const handleBulkInput = (text: string) => {
    // Split by comma, newline, or space
    const numbers = text
      .split(/[\n,\s]+/)
      .map((n) => n.trim())
      .filter((n) => n.length > 0);

    const unique = [...new Set([...orderNumbers, ...numbers])];
    setOrderNumbers(unique);
    setNewOrderNumber("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (orderNumbers.length === 0) {
      setError("Please add at least one order number");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await bucketService.addOrdersToBucket(bucketNumber, {
        order_numbers: orderNumbers,
      });
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Failed to add orders to bucket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Add Orders to Bucket
            </h2>
            <p className="text-purple-100 text-sm mt-1 font-mono">
              {bucketNumber}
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
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-lg">
                <span className="font-semibold">Error: </span>
                {error}
              </div>
            )}

            {/* Input Methods */}
            <div className="bg-purple-50 rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Package className="text-purple-600" size={20} />
                <h3 className="text-lg font-semibold text-gray-800">
                  Add Order Numbers
                </h3>
              </div>

              {/* Single Order Input */}
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newOrderNumber}
                  onChange={(e) => setNewOrderNumber(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addOrderNumber();
                    }
                  }}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all font-mono"
                  placeholder="e.g., 202603040001"
                />
                <button
                  type="button"
                  onClick={addOrderNumber}
                  className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 shadow-sm hover:shadow-md transition-all flex items-center gap-2 font-medium"
                >
                  <Plus size={18} />
                  Add
                </button>
              </div>

              {/* Bulk Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Or paste multiple order numbers
                </label>
                <textarea
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all font-mono"
                  rows={3}
                  placeholder="Paste order numbers (separated by comma, space, or new line)"
                  onPaste={(e) => {
                    e.preventDefault();
                    const text = e.clipboardData.getData("text");
                    handleBulkInput(text);
                  }}
                />
                <p className="text-xs text-gray-600 mt-2">
                  📌 Tip: Copy multiple order numbers and paste them here
                </p>
              </div>
            </div>

            {/* Order List */}
            {orderNumbers.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    <span className="bg-purple-600 text-white px-3 py-0.5 rounded-full text-sm">
                      {orderNumbers.length}
                    </span>
                    Orders to Add
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOrderNumbers([])}
                    className="text-sm text-red-600 hover:text-red-700 font-medium hover:underline"
                  >
                    Clear All
                  </button>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto border-2 border-gray-200">
                  <ul className="space-y-2">
                    {orderNumbers.map((orderNumber, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between bg-white px-4 py-3 rounded-lg border border-gray-200 hover:border-purple-300 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="bg-purple-100 p-2 rounded">
                            <Package size={16} className="text-purple-600" />
                          </div>
                          <span className="text-sm font-mono font-medium">
                            {orderNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeOrderNumber(index)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Info Box */}
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
              <h4 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
                <span className="text-lg">ℹ️</span> Important Notes:
              </h4>
              <ul className="text-sm text-blue-800 space-y-1.5 ml-6 list-disc">
                <li>Only orders from your courier provider can be added</li>
                <li>Orders already in another bucket cannot be added</li>
                <li>All added orders will be marked as "At Origin Hub"</li>
              </ul>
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
                disabled={loading || orderNumbers.length === 0}
                className="px-8 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all font-medium"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></span>
                    Adding...
                  </span>
                ) : (
                  `Add ${orderNumbers.length} Order${orderNumbers.length !== 1 ? "s" : ""}`
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
