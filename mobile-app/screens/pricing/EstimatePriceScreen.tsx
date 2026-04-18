/**
 * Estimate Price Screen
 */

import React, { useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import {
  ArrowLeft,
  Calculator,
  Package,
  Ruler,
  Truck,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import {
  Colors,
  Spacing,
  FontSizes,
  BorderRadius,
  Shadows,
} from "@/constants/theme";
import { pricingService } from "@/services/pricing.service";
import { PriceEstimationRequest } from "@/types/pricing";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PackageType = "document" | "package";
type ServiceType = "standard" | "express";

const PACKAGE_TYPES: Array<{
  label: string;
  value: PackageType;
  desc: string;
}> = [
  { label: "Document", value: "document", desc: "Letters, envelopes, papers" },
  { label: "Package", value: "package", desc: "Boxes, parcels, goods" },
];

const SERVICE_TYPES: Array<{
  label: string;
  value: ServiceType;
  desc: string;
}> = [
  { label: "Standard", value: "standard", desc: "3–5 business days" },
  { label: "Express", value: "express", desc: "1–2 business days" },
];

function parseLocation(
  location: string,
): { city: string; state: string } | null {
  const trimmed = location.trim();
  if (!trimmed) return null;
  if (trimmed.includes(",")) {
    const parts = trimmed.split(",").map((p) => p.trim());
    if (parts.length >= 2 && parts[0] && parts[1])
      return { city: parts[0], state: parts[1] };
  }
  return { city: trimmed, state: "" };
}

interface ChipGroupProps {
  label: string;
  options: Array<{ label: string; value: string; desc: string }>;
  selected: string;
  onSelect: (v: string) => void;
}

function ChipGroup({ label, options, selected, onSelect }: ChipGroupProps) {
  return (
    <View style={chip.group}>
      <Text style={chip.groupLabel}>{label}</Text>
      <View style={chip.row}>
        {options.map((opt) => {
          const active = opt.value === selected;
          return (
            <TouchableOpacity
              key={opt.value}
              style={[chip.chip, active && chip.chipActive]}
              onPress={() => onSelect(opt.value)}
              activeOpacity={0.8}
            >
              <Text style={[chip.chipLabel, active && chip.chipLabelActive]}>
                {opt.label}
              </Text>
              <Text style={[chip.chipDesc, active && chip.chipDescActive]}>
                {opt.desc}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const chip = StyleSheet.create({
  group: { marginBottom: Spacing.lg },
  groupLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  row: { flexDirection: "row", gap: Spacing.sm },
  chip: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    backgroundColor: Colors.card,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 2,
  },
  chipLabelActive: { color: Colors.primary },
  chipDesc: { fontSize: FontSizes.xs, color: Colors.mutedForeground },
  chipDescActive: { color: Colors.primaryDark },
});

export default function EstimatePriceScreen() {
  const [toastRef, toast] = useToast();
  const insets = useSafeAreaInsets();

  const [formData, setFormData] = useState({
    packageType: "document" as PackageType,
    weight: "",
    pickupLocation: "",
    deliveryLocation: "",
    serviceType: "standard" as ServiceType,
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
  const [showPriceModal, setShowPriceModal] = useState(false);

  const update = (field: string, value: string) => {
    setFormData((p) => ({ ...p, [field]: value }));
    setErrors((e) => {
      const n = { ...e };
      delete n[field];
      return n;
    });
  };

  const validateForm = () => {
    const e: Record<string, string> = {};
    if (!formData.weight || parseFloat(formData.weight) <= 0) {
      e.weight = "Weight is required and must be > 0";
    }
    const pickup = parseLocation(formData.pickupLocation);
    if (!pickup?.city) e.pickupLocation = "Pickup location is required";
    const delivery = parseLocation(formData.deliveryLocation);
    if (!delivery?.city) e.deliveryLocation = "Delivery location is required";
    if (formData.quantity && parseInt(formData.quantity) < 1)
      e.quantity = "Quantity must be at least 1";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCalculate = async () => {
    if (!validateForm()) return;
    setIsLoading(true);
    setPriceResult(null);

    const pickup = parseLocation(formData.pickupLocation)!;
    const delivery = parseLocation(formData.deliveryLocation)!;

    const requestData: PriceEstimationRequest = {
      package_type: formData.packageType,
      weight: parseFloat(formData.weight),
      pickup_city: pickup.city,
      pickup_state: pickup.state,
      delivery_city: delivery.city,
      delivery_state: delivery.state,
      service_type: formData.serviceType,
      quantity: formData.quantity ? parseInt(formData.quantity) : 1,
    };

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
        setShowPriceModal(true);
      } else {
        const msg = Array.isArray(response.ErrorMessage)
          ? response.ErrorMessage.join(", ")
          : typeof response.ErrorMessage === "object" &&
              response.ErrorMessage !== null
            ? Object.values(response.ErrorMessage).flat().join(", ")
            : typeof response.ErrorMessage === "string"
              ? response.ErrorMessage
              : "Failed to calculate price";
        toast.error(msg);
      }
    } catch {
      setIsLoading(false);
      toast.error("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <View style={styles.container}>
      <Toast ref={toastRef} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <ArrowLeft size={20} color={Colors.text} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Estimate Price</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Package type */}
        <ChipGroup
          label="Package Type"
          options={PACKAGE_TYPES}
          selected={formData.packageType}
          onSelect={(v) => update("packageType", v)}
        />

        {/* Weight & Quantity */}
        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="Weight (kg)"
              placeholder="e.g. 1.5"
              value={formData.weight}
              onChangeText={(t) => update("weight", t)}
              error={errors.weight}
              keyboardType="decimal-pad"
              leftIcon={
                <Package
                  size={14}
                  color={Colors.mutedForeground}
                  strokeWidth={2}
                />
              }
            />
          </View>
          <View style={styles.half}>
            <Input
              label="Quantity"
              placeholder="1"
              value={formData.quantity}
              onChangeText={(t) => update("quantity", t)}
              error={errors.quantity}
              keyboardType="number-pad"
            />
          </View>
        </View>

        {/* Locations */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Pickup Location</Text>
          <LocationAutocomplete
            label=""
            placeholder="Select pickup city"
            value={formData.pickupLocation}
            onChangeText={(t) => update("pickupLocation", t)}
            error={errors.pickupLocation}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Delivery Location</Text>
          <LocationAutocomplete
            label=""
            placeholder="Select delivery city"
            value={formData.deliveryLocation}
            onChangeText={(t) => update("deliveryLocation", t)}
            error={errors.deliveryLocation}
          />
        </View>

        {/* Service type */}
        <ChipGroup
          label="Service Type"
          options={SERVICE_TYPES}
          selected={formData.serviceType}
          onSelect={(v) => update("serviceType", v)}
        />

        {/* Optional dimensions */}
        <View style={styles.dimSection}>
          <View style={styles.dimHeader}>
            <Ruler size={14} color={Colors.mutedForeground} strokeWidth={2} />
            <Text style={styles.dimLabel}>Dimensions (optional)</Text>
          </View>
          <View style={styles.dimRow}>
            {(["length", "width", "height"] as const).map((dim) => (
              <View key={dim} style={styles.third}>
                <Input
                  label={`${dim.charAt(0).toUpperCase() + dim.slice(1)} cm`}
                  placeholder="0"
                  value={formData[dim]}
                  onChangeText={(t) => update(dim, t)}
                  keyboardType="decimal-pad"
                />
              </View>
            ))}
          </View>
        </View>

        {/* CTA */}
        <Button
          title="Calculate Price"
          onPress={handleCalculate}
          isLoading={isLoading}
          fullWidth
          size="lg"
        />
      </ScrollView>

      <Modal
        visible={showPriceModal && Boolean(priceResult)}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPriceModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalPanel,
              { paddingBottom: insets.bottom + Spacing.lg },
            ]}
          >
            <View style={styles.modalHandle} />

            {priceResult ? (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <View style={styles.resultIconWrap}>
                    <Calculator
                      size={24}
                      color={Colors.primary}
                      strokeWidth={2}
                    />
                  </View>
                  <View>
                    <Text style={styles.resultLabel}>Estimated Price</Text>
                    <Text style={styles.resultPrice}>
                      NPR {priceResult.total_price.toFixed(2)}
                    </Text>
                  </View>
                </View>

                <View style={styles.resultDivider} />

                {[
                  {
                    label: "Quantity",
                    value: `${priceResult.quantity} item(s)`,
                  },
                  {
                    label: "Weight per item",
                    value: `${priceResult.weight_per_item.toFixed(2)} kg`,
                  },
                  {
                    label: "Total weight",
                    value: `${priceResult.total_weight.toFixed(2)} kg`,
                  },
                ].map(({ label, value }) => (
                  <View key={label} style={styles.resultRow}>
                    <Text style={styles.resultRowLabel}>{label}</Text>
                    <Text style={styles.resultRowValue}>{value}</Text>
                  </View>
                ))}

                <View style={styles.resultFooter}>
                  <Truck
                    size={14}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                  <Text style={styles.resultFooterText}>
                    {formData.serviceType === "express"
                      ? "Express delivery · 1–2 days"
                      : "Standard delivery · 3–5 days"}
                  </Text>
                </View>
              </View>
            ) : null}

            <Button
              title="Close"
              onPress={() => setShowPriceModal(false)}
              fullWidth
              size="lg"
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.muted },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "800",
    color: Colors.text,
  },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  row: { flexDirection: "row", gap: Spacing.sm, marginBottom: Spacing.xs },
  half: { flex: 1 },
  section: { marginBottom: Spacing.md },
  sectionLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  dimSection: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  dimHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  dimLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.mutedForeground,
  },
  dimRow: { flexDirection: "row", gap: Spacing.sm },
  third: { flex: 1 },
  resultCard: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.md,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  resultIconWrap: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  resultLabel: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    fontWeight: "500",
  },
  resultPrice: {
    fontSize: FontSizes["3xl"],
    fontWeight: "800",
    color: Colors.primary,
  },
  resultDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xs,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 2,
  },
  resultRowLabel: { fontSize: FontSizes.sm, color: Colors.mutedForeground },
  resultRowValue: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.text,
  },
  resultFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  resultFooterText: { fontSize: FontSizes.xs, color: Colors.mutedForeground },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalPanel: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: BorderRadius.full,
    alignSelf: "center",
    backgroundColor: Colors.border,
    marginBottom: Spacing.sm,
  },
});
