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
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Package2,
  Sparkles,
  Truck,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PickupLocationMapPicker } from "@/components/ui/PickupLocationMapPicker";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { orderRequestService } from "@/services/order-request.service";
import { pricingService } from "@/services/pricing.service";
import { OrderRequestCreatePayload } from "@/types/order-request";
import { PriceEstimationResult } from "@/types/pricing";

type PackageType = "document" | "package";
type ServiceType = "standard" | "express";
type ValidationMode = "estimate" | "submit";

interface FormState {
  pickupName: string;
  pickupPhone: string;
  pickupAddress: string;
  pickupLocation: string;
  pickupLatitude: string;
  pickupLongitude: string;
  deliveryName: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryLocation: string;
  deliveryLatitude: string;
  deliveryLongitude: string;
  packageType: PackageType;
  serviceType: ServiceType;
  weight: string;
  length: string;
  width: string;
  height: string;
  packageDescription: string;
}

const packageTypes: Array<{ label: string; value: PackageType }> = [
  { label: "Document", value: "document" },
  { label: "Package", value: "package" },
];

const serviceTypes: Array<{ label: string; value: ServiceType }> = [
  { label: "Standard", value: "standard" },
  { label: "Express", value: "express" },
];

function parseLocation(
  location: string,
): { city: string; state: string } | null {
  const trimmed = location.trim();
  if (!trimmed) return null;

  if (trimmed.includes(",")) {
    const parts = trimmed.split(",").map((part) => part.trim());
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return { city: parts[0], state: parts[1] };
    }
  }

  return { city: trimmed, state: "" };
}

function normalizeStateForApi(state: string): string {
  return state
    .trim()
    .replace(/\s+province\s*$/i, "")
    .replace(/\s{2,}/g, " ");
}

function toFixedNumber(value: number, decimalPlaces: number): number {
  return Number(value.toFixed(decimalPlaces));
}

function getErrorMessage(errorMessage: unknown, fallback: string): string {
  if (!errorMessage) return fallback;

  if (Array.isArray(errorMessage)) {
    return errorMessage.join(", ");
  }

  if (typeof errorMessage === "string") {
    return errorMessage;
  }

  if (typeof errorMessage === "object") {
    const values = Object.values(
      errorMessage as Record<string, unknown>,
    ).flatMap((value) => (Array.isArray(value) ? value : [value]));
    const filteredValues = values
      .map((value) => String(value))
      .filter(Boolean)
      .join(", ");
    return filteredValues || fallback;
  }

  return fallback;
}

export default function CreateOrderRequestScreen() {
  const { user } = useAuth();
  const defaultPickupName =
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();

  const [formData, setFormData] = useState<FormState>({
    pickupName: defaultPickupName,
    pickupPhone: user?.phone_number ?? "",
    pickupAddress: "",
    pickupLocation: "",
    pickupLatitude: "",
    pickupLongitude: "",
    deliveryName: "",
    deliveryPhone: "",
    deliveryAddress: "",
    deliveryLocation: "",
    deliveryLatitude: "",
    deliveryLongitude: "",
    packageType: "document",
    serviceType: "standard",
    weight: "",
    length: "",
    width: "",
    height: "",
    packageDescription: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isEstimating, setIsEstimating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [mapPickerTarget, setMapPickerTarget] = useState<"pickup" | "delivery">(
    "pickup",
  );
  const [estimateResult, setEstimateResult] =
    useState<PriceEstimationResult | null>(null);

  const clearTransientState = (field: string) => {
    setEstimateResult(null);
    setErrors((currentErrors) => {
      if (
        !currentErrors[field] &&
        !(
          field === "pickupLatitude" ||
          field === "pickupLongitude" ||
          field === "deliveryLatitude" ||
          field === "deliveryLongitude"
        )
      ) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      if (field === "pickupLatitude" || field === "pickupLongitude") {
        delete nextErrors.pickupPin;
      }
      if (field === "deliveryLatitude" || field === "deliveryLongitude") {
        delete nextErrors.deliveryPin;
      }
      return nextErrors;
    });
  };

  const openMapPickerFor = (target: "pickup" | "delivery") => {
    setMapPickerTarget(target);
    setShowMapPicker(true);
  };

  const updateFormData = (field: keyof FormState, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
    clearTransientState(field);
  };

  const validateForm = (mode: ValidationMode) => {
    const nextErrors: Record<string, string> = {};

    if (!formData.pickupName.trim())
      nextErrors.pickupName = "Pickup name is required";
    if (!formData.pickupPhone.trim())
      nextErrors.pickupPhone = "Pickup phone is required";
    if (!formData.pickupAddress.trim())
      nextErrors.pickupAddress = "Pickup address is required";
    if (!formData.deliveryName.trim())
      nextErrors.deliveryName = "Delivery name is required";
    if (!formData.deliveryPhone.trim())
      nextErrors.deliveryPhone = "Delivery phone is required";
    if (!formData.deliveryAddress.trim())
      nextErrors.deliveryAddress = "Delivery address is required";

    const pickupLocation = parseLocation(formData.pickupLocation);
    if (!pickupLocation?.city || !pickupLocation?.state) {
      nextErrors.pickupLocation = "Choose pickup city and state from the list";
    }

    const deliveryLocation = parseLocation(formData.deliveryLocation);
    if (!deliveryLocation?.city || !deliveryLocation?.state) {
      nextErrors.deliveryLocation =
        "Choose delivery city and state from the list";
    }

    if (!formData.weight.trim() || Number(formData.weight) <= 0) {
      nextErrors.weight = "Weight must be greater than 0";
    }

    if (showOptionalFields) {
      const optionalDimensions: Array<
        keyof Pick<FormState, "length" | "width" | "height">
      > = ["length", "width", "height"];
      optionalDimensions.forEach((field) => {
        if (formData[field].trim() && Number(formData[field]) <= 0) {
          nextErrors[field] = "Value must be greater than 0";
        }
      });
    }

    if (mode === "submit") {
      if (!estimateResult) {
        nextErrors.estimate = "Preview the price before submitting the request";
      }

      if (
        !formData.pickupLatitude.trim() ||
        !formData.pickupLongitude.trim() ||
        Number.isNaN(Number(formData.pickupLatitude)) ||
        Number.isNaN(Number(formData.pickupLongitude))
      ) {
        nextErrors.pickupPin = "Pin the pickup coordinates before submitting";
      }

      if (
        !formData.deliveryLatitude.trim() ||
        !formData.deliveryLongitude.trim() ||
        Number.isNaN(Number(formData.deliveryLatitude)) ||
        Number.isNaN(Number(formData.deliveryLongitude))
      ) {
        nextErrors.deliveryPin =
          "Pin the delivery coordinates before submitting";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildPayload = (): OrderRequestCreatePayload | null => {
    const pickupLocation = parseLocation(formData.pickupLocation);
    const deliveryLocation = parseLocation(formData.deliveryLocation);

    if (!pickupLocation || !deliveryLocation) {
      return null;
    }

    const payload: OrderRequestCreatePayload = {
      pickup_name: formData.pickupName.trim(),
      pickup_phone: formData.pickupPhone.trim(),
      pickup_address: formData.pickupAddress.trim(),
      pickup_city: pickupLocation.city,
      pickup_state: normalizeStateForApi(pickupLocation.state),
      pickup_latitude: toFixedNumber(Number(formData.pickupLatitude), 6),
      pickup_longitude: toFixedNumber(Number(formData.pickupLongitude), 6),
      delivery_name: formData.deliveryName.trim(),
      delivery_phone: formData.deliveryPhone.trim(),
      delivery_address: formData.deliveryAddress.trim(),
      delivery_city: deliveryLocation.city,
      delivery_state: normalizeStateForApi(deliveryLocation.state),
      delivery_latitude: toFixedNumber(Number(formData.deliveryLatitude), 6),
      delivery_longitude: toFixedNumber(Number(formData.deliveryLongitude), 6),
      package_type: formData.packageType,
      weight: toFixedNumber(Number(formData.weight), 2),
      service_type: formData.serviceType,
      estimated_price: toFixedNumber(
        Number(estimateResult?.total_price || 0),
        2,
      ),
    };

    if (formData.packageDescription.trim()) {
      payload.package_description = formData.packageDescription.trim();
    }

    if (
      formData.length.trim() &&
      formData.width.trim() &&
      formData.height.trim()
    ) {
      payload.length = toFixedNumber(Number(formData.length), 2);
      payload.width = toFixedNumber(Number(formData.width), 2);
      payload.height = toFixedNumber(Number(formData.height), 2);
    }

    return payload;
  };

  const handleEstimatePrice = async () => {
    if (!validateForm("estimate")) return;

    const pickupLocation = parseLocation(formData.pickupLocation);
    const deliveryLocation = parseLocation(formData.deliveryLocation);

    if (!pickupLocation || !deliveryLocation) {
      Alert.alert(
        "Missing location",
        "Select both pickup and delivery locations.",
      );
      return;
    }

    setIsEstimating(true);
    setEstimateResult(null);

    const estimatePayload = {
      package_type: formData.packageType,
      weight: toFixedNumber(Number(formData.weight), 2),
      pickup_city: pickupLocation.city,
      pickup_state: normalizeStateForApi(pickupLocation.state),
      delivery_city: deliveryLocation.city,
      delivery_state: normalizeStateForApi(deliveryLocation.state),
      service_type: formData.serviceType,
      ...(formData.length.trim() &&
      formData.width.trim() &&
      formData.height.trim()
        ? {
            length: toFixedNumber(Number(formData.length), 2),
            width: toFixedNumber(Number(formData.width), 2),
            height: toFixedNumber(Number(formData.height), 2),
          }
        : {}),
    };

    const response = await pricingService.estimatePrice(estimatePayload);
    setIsEstimating(false);

    if (response.IsSuccess && response.Result) {
      setEstimateResult(response.Result);
      return;
    }

    Alert.alert(
      "Estimate unavailable",
      getErrorMessage(
        response.ErrorMessage,
        "Failed to estimate the delivery price.",
      ),
    );
  };

  const handleSubmit = async () => {
    if (!validateForm("submit")) {
      if (
        !formData.pickupLatitude.trim() ||
        !formData.pickupLongitude.trim() ||
        Number.isNaN(Number(formData.pickupLatitude)) ||
        Number.isNaN(Number(formData.pickupLongitude))
      ) {
        openMapPickerFor("pickup");
        Alert.alert(
          "Pickup location pin required",
          "Please pin your pickup location on the map before submitting your request.",
        );
      } else if (
        !formData.deliveryLatitude.trim() ||
        !formData.deliveryLongitude.trim() ||
        Number.isNaN(Number(formData.deliveryLatitude)) ||
        Number.isNaN(Number(formData.deliveryLongitude))
      ) {
        openMapPickerFor("delivery");
        Alert.alert(
          "Delivery location pin required",
          "Please pin your delivery location on the map before submitting your request.",
        );
      } else if (!estimateResult) {
        Alert.alert(
          "Preview required",
          "Please preview the price first, then submit your request.",
        );
      }
      return;
    }

    const payload = buildPayload();
    if (!payload) {
      Alert.alert(
        "Invalid location",
        "Please select valid pickup and delivery locations.",
      );
      return;
    }

    setIsSubmitting(true);
    const response = await orderRequestService.createOrderRequest(payload);
    setIsSubmitting(false);

    if (response.IsSuccess && response.Result) {
      Alert.alert("Request submitted", response.Result.message, [
        {
          text: "Back to home",
          onPress: () => router.back(),
        },
      ]);
      return;
    }

    Alert.alert(
      "Submission failed",
      getErrorMessage(
        response.ErrorMessage,
        "Failed to submit the order request.",
      ),
    );
  };

  const SelectionChips = ({
    title,
    options,
    selectedValue,
    onSelect,
  }: {
    title: string;
    options: Array<{ label: string; value: string }>;
    selectedValue: string;
    onSelect: (value: string) => void;
  }) => (
    <View style={styles.blockSection}>
      <Text style={[styles.sectionTitle, { color: Colors.text }]}>{title}</Text>
      <View style={styles.chipRow}>
        {options.map((option) => {
          const selected = option.value === selectedValue;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? Colors.primary : Colors.card,
                  borderColor: selected ? Colors.primary : Colors.border,
                },
              ]}
              onPress={() => onSelect(option.value)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: selected ? Colors.primaryForeground : Colors.text },
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <View style={[styles.header, { backgroundColor: Colors.background }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={Colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Shipment Request</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.card,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Truck size={20} color={Colors.primary} strokeWidth={2} />
              <Text style={[styles.cardTitle, { color: Colors.text }]}>
                Pickup
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Input
                label="Name"
                placeholder="Pickup contact"
                value={formData.pickupName}
                onChangeText={(text) => updateFormData("pickupName", text)}
                error={errors.pickupName}
              />
            </View>
            <View style={styles.halfWidth}>
              <Input
                label="Phone"
                placeholder="98XXXXXXXX"
                value={formData.pickupPhone}
                onChangeText={(text) => updateFormData("pickupPhone", text)}
                error={errors.pickupPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <Input
            label="Address"
            placeholder="Street, area, landmarks"
            value={formData.pickupAddress}
            onChangeText={(text) => updateFormData("pickupAddress", text)}
            error={errors.pickupAddress}
            multiline
            numberOfLines={3}
            style={styles.multilineInput}
          />

          <LocationAutocomplete
            label="City, State"
            placeholder="Select pickup city, state"
            value={formData.pickupLocation}
            onChangeText={(text) => updateFormData("pickupLocation", text)}
            error={errors.pickupLocation}
          />

          <TouchableOpacity
            style={[
              styles.mapPinTrigger,
              {
                backgroundColor: Colors.card,
                borderColor: errors.pickupPin
                  ? Colors.destructive
                  : Colors.border,
              },
            ]}
            onPress={() => openMapPickerFor("pickup")}
            activeOpacity={0.8}
          >
            <View style={styles.mapPinLeft}>
              <MapPin size={20} color={Colors.primary} strokeWidth={2} />
              <View>
                <Text style={[styles.mapPinTitle, { color: Colors.text }]}>
                  Pin pickup location on map
                </Text>
                <Text
                  style={[
                    styles.mapPinSubtitle,
                    { color: Colors.mutedForeground },
                  ]}
                >
                  {formData.pickupLatitude && formData.pickupLongitude
                    ? formData.pickupLocation || "Pickup location pinned"
                    : "Tap to select pickup pin"}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
          {errors.pickupPin ? (
            <Text style={styles.pickupPinError}>{errors.pickupPin}</Text>
          ) : null}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Package2 size={20} color={Colors.primary} strokeWidth={2} />
              <Text style={[styles.cardTitle, { color: Colors.text }]}>
                Delivery
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Input
                label="Name"
                placeholder="Receiver name"
                value={formData.deliveryName}
                onChangeText={(text) => updateFormData("deliveryName", text)}
                error={errors.deliveryName}
              />
            </View>
            <View style={styles.halfWidth}>
              <Input
                label="Phone"
                placeholder="98XXXXXXXX"
                value={formData.deliveryPhone}
                onChangeText={(text) => updateFormData("deliveryPhone", text)}
                error={errors.deliveryPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <Input
            label="Address"
            placeholder="Street, area, landmarks"
            value={formData.deliveryAddress}
            onChangeText={(text) => updateFormData("deliveryAddress", text)}
            error={errors.deliveryAddress}
            multiline
            numberOfLines={3}
            style={styles.multilineInput}
          />

          <LocationAutocomplete
            label="City, State"
            placeholder="Select delivery city, state"
            value={formData.deliveryLocation}
            onChangeText={(text) => updateFormData("deliveryLocation", text)}
            error={errors.deliveryLocation}
          />

          <TouchableOpacity
            style={[
              styles.mapPinTrigger,
              {
                backgroundColor: Colors.card,
                borderColor: errors.deliveryPin
                  ? Colors.destructive
                  : Colors.border,
              },
            ]}
            onPress={() => openMapPickerFor("delivery")}
            activeOpacity={0.8}
          >
            <View style={styles.mapPinLeft}>
              <MapPin size={20} color={Colors.primary} strokeWidth={2} />
              <View>
                <Text style={[styles.mapPinTitle, { color: Colors.text }]}>
                  Pin delivery location on map
                </Text>
                <Text
                  style={[
                    styles.mapPinSubtitle,
                    { color: Colors.mutedForeground },
                  ]}
                >
                  {formData.deliveryLatitude && formData.deliveryLongitude
                    ? formData.deliveryLocation || "Delivery location pinned"
                    : "Tap to select delivery pin"}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
          {errors.deliveryPin ? (
            <Text style={styles.pickupPinError}>{errors.deliveryPin}</Text>
          ) : null}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <SelectionChips
            title="Package Type"
            options={packageTypes}
            selectedValue={formData.packageType}
            onSelect={(value) =>
              updateFormData("packageType", value as PackageType)
            }
          />

          <SelectionChips
            title="Service Type"
            options={serviceTypes}
            selectedValue={formData.serviceType}
            onSelect={(value) =>
              updateFormData("serviceType", value as ServiceType)
            }
          />

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Input
                label="Weight (kg)"
                placeholder="0.50"
                value={formData.weight}
                onChangeText={(text) => updateFormData("weight", text)}
                error={errors.weight}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.halfWidth}>
              <TouchableOpacity
                style={[styles.optionalToggle, { borderColor: Colors.border }]}
                onPress={() => setShowOptionalFields((current) => !current)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.optionalToggleLabel, { color: Colors.text }]}
                >
                  More details
                </Text>
                {showOptionalFields ? (
                  <ChevronUp
                    size={18}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                ) : (
                  <ChevronDown
                    size={18}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {showOptionalFields ? (
            <>
              <View style={styles.row}>
                <View style={styles.thirdWidth}>
                  <Input
                    label="Length"
                    placeholder="cm"
                    value={formData.length}
                    onChangeText={(text) => updateFormData("length", text)}
                    error={errors.length}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.thirdWidth}>
                  <Input
                    label="Width"
                    placeholder="cm"
                    value={formData.width}
                    onChangeText={(text) => updateFormData("width", text)}
                    error={errors.width}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.thirdWidth}>
                  <Input
                    label="Height"
                    placeholder="cm"
                    value={formData.height}
                    onChangeText={(text) => updateFormData("height", text)}
                    error={errors.height}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <Input
                label="Package description"
                placeholder="Optional note about the parcel"
                value={formData.packageDescription}
                onChangeText={(text) =>
                  updateFormData("packageDescription", text)
                }
                multiline
                numberOfLines={3}
                style={styles.multilineInput}
              />
            </>
          ) : null}
        </View>

        <Button
          title="Preview Price"
          onPress={handleEstimatePrice}
          isLoading={isEstimating}
          fullWidth
        />

        {errors.estimate ? (
          <Text style={styles.estimateError}>{errors.estimate}</Text>
        ) : null}

        {estimateResult ? (
          <View
            style={[
              styles.estimateCard,
              { backgroundColor: Colors.card, borderColor: Colors.border },
            ]}
          >
            <View style={styles.estimateHeader}>
              <View style={styles.estimateHeaderLeft}>
                <CheckCircle2
                  size={20}
                  color={Colors.primary}
                  strokeWidth={2}
                />
                <Text style={[styles.estimateTitle, { color: Colors.text }]}>
                  Price Preview
                </Text>
              </View>
              <Text style={[styles.estimateAmount, { color: Colors.primary }]}>
                NPR {estimateResult.total_price.toFixed(2)}
              </Text>
            </View>
            <Text
              style={[styles.estimateBody, { color: Colors.mutedForeground }]}
            >
              If this price works for you, submit the request and the courier
              can review it.
            </Text>
          </View>
        ) : null}

        <Button
          title={estimateResult ? "Submit Request" : "Preview price first"}
          onPress={handleSubmit}
          isLoading={isSubmitting}
          fullWidth
          disabled={!estimateResult || isSubmitting}
        />
      </ScrollView>

      <PickupLocationMapPicker
        visible={showMapPicker}
        initialLatitude={
          mapPickerTarget === "pickup"
            ? formData.pickupLatitude
              ? Number(formData.pickupLatitude)
              : undefined
            : formData.deliveryLatitude
              ? Number(formData.deliveryLatitude)
              : undefined
        }
        initialLongitude={
          mapPickerTarget === "pickup"
            ? formData.pickupLongitude
              ? Number(formData.pickupLongitude)
              : undefined
            : formData.deliveryLongitude
              ? Number(formData.deliveryLongitude)
              : undefined
        }
        title={
          mapPickerTarget === "pickup"
            ? "Pin Pickup Location"
            : "Pin Delivery Location"
        }
        confirmButtonTitle={
          mapPickerTarget === "pickup"
            ? "Confirm Pickup Pin"
            : "Confirm Delivery Pin"
        }
        pinRequiredMessage={
          mapPickerTarget === "pickup"
            ? "Tap on the map to choose pickup location."
            : "Tap on the map to choose delivery location."
        }
        onClose={() => setShowMapPicker(false)}
        onConfirm={({ latitude, longitude, city, state }) => {
          if (mapPickerTarget === "pickup") {
            updateFormData("pickupLatitude", latitude.toFixed(6));
            updateFormData("pickupLongitude", longitude.toFixed(6));

            if (city && state) {
              updateFormData("pickupLocation", `${city}, ${state}`);
            }
          } else {
            updateFormData("deliveryLatitude", latitude.toFixed(6));
            updateFormData("deliveryLongitude", longitude.toFixed(6));

            if (city && state) {
              updateFormData("deliveryLocation", `${city}, ${state}`);
            }
          }

          setShowMapPicker(false);
        }}
      />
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
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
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
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  heroCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  heroIconWrap: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: "rgba(79, 70, 229, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroCopy: {
    flex: 1,
  },
  heroTitle: {
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
  heroSubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
    lineHeight: 20,
  },
  card: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
  },
  cardHeader: {
    marginBottom: Spacing.sm,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  cardTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  halfWidth: {
    flex: 1,
  },
  thirdWidth: {
    flex: 1,
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  blockSection: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    marginBottom: Spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  chip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
  },
  optionalToggle: {
    marginTop: 26,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionalToggleLabel: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  mapPinTrigger: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  mapPinLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  mapPinTitle: {
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
  mapPinSubtitle: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  pickupPinError: {
    color: Colors.destructive,
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
  },
  estimateError: {
    color: Colors.destructive,
    fontSize: FontSizes.sm,
    marginTop: -Spacing.sm,
  },
  estimateCard: {
    borderWidth: 1,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
  },
  estimateHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  estimateHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  estimateTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  estimateAmount: {
    fontSize: FontSizes.lg,
    fontWeight: "800",
  },
  estimateBody: {
    marginTop: Spacing.sm,
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
});
