/**
 * Estimate Price Screen
 * Calculate delivery price estimation
 */

import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { ArrowLeft, Package, DollarSign } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { pricingService } from "@/services/pricing.service";
import { PriceEstimationRequest } from "@/types/pricing";

export default function EstimatePriceScreen() {
  const [formData, setFormData] = useState({
    packageType: "document" as "document" | "package",
    weight: "",
    pickupLocation: "",
    deliveryLocation: "",
    serviceType: "standard" as "standard" | "express",
    quantity: "1",
    length: "",
    width: "",
    height: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [priceResult, setPriceResult] = useState<{
    total_price: number;
    quantity: number;
    weight_per_item: number;
    total_weight: number;
  } | null>(null);

  const packageTypes = [
    { label: "Document", value: "document" },
    { label: "Package", value: "package" },
  ];

  const serviceTypes = [
    { label: "Standard", value: "standard" },
    { label: "Express", value: "express" },
  ];

  const updateFormData = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    const newErrors = { ...errors };
    delete newErrors[field];
    setErrors(newErrors);
  };

  const parseLocation = (
    location: string,
  ): { city: string; state: string } | null => {
    const trimmed = location.trim();
    if (!trimmed) return null;

    // Check if location has comma (City, State format)
    if (trimmed.includes(",")) {
      const parts = trimmed.split(",").map((part) => part.trim());
      if (parts.length >= 2 && parts[0] && parts[1]) {
        return { city: parts[0], state: parts[1] };
      }
    }

    // If no comma, treat entire input as city name (state optional)
    return { city: trimmed, state: "" };
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.weight || parseFloat(formData.weight) <= 0) {
      newErrors.weight = "Weight is required and must be greater than 0";
    }

    const pickupParsed = parseLocation(formData.pickupLocation);
    if (!pickupParsed || !pickupParsed.city) {
      newErrors.pickupLocation = "Pickup location is required";
    }

    const deliveryParsed = parseLocation(formData.deliveryLocation);
    if (!deliveryParsed || !deliveryParsed.city) {
      newErrors.deliveryLocation = "Delivery location is required";
    }

    if (formData.quantity && parseInt(formData.quantity) < 1) {
      newErrors.quantity = "Quantity must be at least 1";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCalculate = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    setPriceResult(null);

    // Parse locations to extract city and state
    const pickupParsed = parseLocation(formData.pickupLocation);
    const deliveryParsed = parseLocation(formData.deliveryLocation);

    if (!pickupParsed || !deliveryParsed) {
      Alert.alert("Error", "Invalid location format");
      setIsLoading(false);
      return;
    }

    const requestData: PriceEstimationRequest = {
      package_type: formData.packageType,
      weight: parseFloat(formData.weight),
      pickup_city: pickupParsed.city,
      pickup_state: pickupParsed.state,
      delivery_city: deliveryParsed.city,
      delivery_state: deliveryParsed.state,
      service_type: formData.serviceType,
      quantity: formData.quantity ? parseInt(formData.quantity) : 1,
    };

    // Add optional dimensions
    if (formData.length && formData.width && formData.height) {
      requestData.length = parseFloat(formData.length);
      requestData.width = parseFloat(formData.width);
      requestData.height = parseFloat(formData.height);
    }

    try {
      const response = await pricingService.estimatePrice(requestData);
      setIsLoading(false);

      if (response.IsSuccess && response.Result) {
        setPriceResult(response.Result);
      } else {
        let errorMsg = "Failed to calculate price";

        if (Array.isArray(response.ErrorMessage)) {
          errorMsg = response.ErrorMessage.join(", ");
        } else if (
          typeof response.ErrorMessage === "object" &&
          response.ErrorMessage !== null
        ) {
          errorMsg = Object.values(response.ErrorMessage).flat().join(", ");
        } else if (typeof response.ErrorMessage === "string") {
          errorMsg = response.ErrorMessage;
        }

        Alert.alert("Calculation Failed", errorMsg);
      }
    } catch (error) {
      setIsLoading(false);
      Alert.alert("Error", "An unexpected error occurred");
    }
  };

  const SelectButton = ({
    label,
    value,
    selected,
    onPress,
  }: {
    label: string;
    value: string;
    selected: boolean;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[
        styles.selectButton,
        {
          backgroundColor: selected ? Colors.primary : Colors.card,
          borderColor: selected ? Colors.primary : Colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text
        style={[
          styles.selectButtonText,
          { color: selected ? "#FFFFFF" : Colors.text },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: Colors.background }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={Colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Estimate Price</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Package Type Selection */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: Colors.text }]}>
            Package Type
          </Text>
          <View style={styles.selectGroup}>
            {packageTypes.map((type) => (
              <SelectButton
                key={type.value}
                label={type.label}
                value={type.value}
                selected={formData.packageType === type.value}
                onPress={() => updateFormData("packageType", type.value)}
              />
            ))}
          </View>
        </View>

        {/* Weight & Quantity */}
        <View style={styles.row}>
          <View style={styles.halfWidth}>
            <Input
              label="Weight (kg)"
              placeholder="0.0"
              value={formData.weight}
              onChangeText={(text) => updateFormData("weight", text)}
              error={errors.weight}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.halfWidth}>
            <Input
              label="Quantity"
              placeholder="1"
              value={formData.quantity}
              onChangeText={(text) => updateFormData("quantity", text)}
              error={errors.quantity}
              keyboardType="number-pad"
            />
          </View>
        </View>

        {/* Optional Dimensions */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: Colors.text }]}>
            Dimensions (Optional)
          </Text>
          <View style={styles.row}>
            <View style={styles.thirdWidth}>
              <Input
                label="Length (cm)"
                placeholder="0"
                value={formData.length}
                onChangeText={(text) => updateFormData("length", text)}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.thirdWidth}>
              <Input
                label="Width (cm)"
                placeholder="0"
                value={formData.width}
                onChangeText={(text) => updateFormData("width", text)}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.thirdWidth}>
              <Input
                label="Height (cm)"
                placeholder="0"
                value={formData.height}
                onChangeText={(text) => updateFormData("height", text)}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        {/* Pickup Location */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: Colors.text }]}>
            Pickup Location
          </Text>
          <LocationAutocomplete
            label=""
            placeholder="Enter pickup location city"
            value={formData.pickupLocation}
            onChangeText={(text) => updateFormData("pickupLocation", text)}
            error={errors.pickupLocation}
          />
        </View>

        {/* Delivery Location */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: Colors.text }]}>
            Delivery Location
          </Text>
          <LocationAutocomplete
            label=""
            placeholder="Enter delivery location city"
            value={formData.deliveryLocation}
            onChangeText={(text) => updateFormData("deliveryLocation", text)}
            error={errors.deliveryLocation}
          />
        </View>

        {/* Service Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: Colors.text }]}>
            Service Type
          </Text>
          <View style={styles.selectGroup}>
            {serviceTypes.map((type) => (
              <SelectButton
                key={type.value}
                label={type.label}
                value={type.value}
                selected={formData.serviceType === type.value}
                onPress={() => updateFormData("serviceType", type.value)}
              />
            ))}
          </View>
        </View>

        {/* Calculate Button */}
        <Button
          title="Calculate Price"
          onPress={handleCalculate}
          isLoading={isLoading}
          fullWidth
        />

        {/* Price Result */}
        {priceResult && (
          <View style={[styles.resultCard, { backgroundColor: Colors.card }]}>
            <View style={styles.resultHeader}>
              <DollarSign size={32} color={Colors.primary} strokeWidth={2} />
              <Text style={[styles.resultTitle, { color: Colors.text }]}>
                Estimated Price
              </Text>
            </View>
            <Text style={[styles.priceAmount, { color: Colors.primary }]}>
              NPR {priceResult.total_price.toFixed(2)}
            </Text>
            <View style={styles.resultDetails}>
              <View style={styles.resultRow}>
                <Text
                  style={[
                    styles.resultLabel,
                    { color: Colors.mutedForeground },
                  ]}
                >
                  Quantity:
                </Text>
                <Text style={[styles.resultValue, { color: Colors.text }]}>
                  {priceResult.quantity} item(s)
                </Text>
              </View>
              <View style={styles.resultRow}>
                <Text
                  style={[
                    styles.resultLabel,
                    { color: Colors.mutedForeground },
                  ]}
                >
                  Weight per item:
                </Text>
                <Text style={[styles.resultValue, { color: Colors.text }]}>
                  {priceResult.weight_per_item.toFixed(2)} kg
                </Text>
              </View>
              <View style={styles.resultRow}>
                <Text
                  style={[
                    styles.resultLabel,
                    { color: Colors.mutedForeground },
                  ]}
                >
                  Total weight:
                </Text>
                <Text style={[styles.resultValue, { color: Colors.text }]}>
                  {priceResult.total_weight.toFixed(2)} kg
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingTop: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: FontSizes.xl,
    fontWeight: "bold",
    color: Colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionLabel: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  selectGroup: {
    flexDirection: "row",
    gap: Spacing.sm,
    flexWrap: "wrap",
  },
  selectButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  selectButtonText: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  halfWidth: {
    flex: 1,
  },
  thirdWidth: {
    flex: 1,
  },
  resultCard: {
    marginTop: Spacing.xl,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  resultTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "600",
  },
  priceAmount: {
    fontSize: FontSizes.xxxl,
    fontWeight: "bold",
    marginBottom: Spacing.md,
  },
  resultDetails: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  resultLabel: {
    fontSize: FontSizes.md,
  },
  resultValue: {
    fontSize: FontSizes.md,
    fontWeight: "500",
  },
});
