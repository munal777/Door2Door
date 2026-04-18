import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  Briefcase,
  MapPin,
  Package2,
  Star,
  Truck,
  X,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PickupLocationMapPicker } from "@/components/ui/PickupLocationMapPicker";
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
import { useAuth } from "@/contexts/AuthContext";
import { addressService } from "@/services/address.service";
import { orderRequestService } from "@/services/order-request.service";
import { pricingService } from "@/services/pricing.service";
import { SavedAddress } from "@/types/address";
import {
  OrderRequestCreatePayload,
  OrderRequestPaymentMethod,
} from "@/types/order-request";
import { PriceEstimationResult } from "@/types/pricing";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Types ────────────────────────────────────────────────────────────────────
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
  paymentMethod: OrderRequestPaymentMethod;
  weight: string;
  length: string;
  width: string;
  height: string;
  packageDescription: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const PACKAGE_TYPES: Array<{ label: string; value: PackageType }> = [
  { label: "Document", value: "document" },
  { label: "Package", value: "package" },
];
const SERVICE_TYPES: Array<{ label: string; value: ServiceType }> = [
  { label: "Standard", value: "standard" },
  { label: "Express", value: "express" },
];
const PAYMENT_METHODS: Array<{
  label: string;
  value: OrderRequestPaymentMethod;
  hint: string;
}> = [
  {
    label: "Cash on Delivery",
    value: "cod",
    hint: "Receiver pays when parcel is delivered",
  },
  {
    label: "eSewa",
    value: "esewa",
    hint: "Pay online after courier accepts the request",
  },
  {
    label: "Sender Prepaid",
    value: "sender_prepaid",
    hint: "Sender handles payment before delivery",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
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

function normalizeStateForApi(state: string): string {
  return state
    .trim()
    .replace(/\s+province\s*$/i, "")
    .replace(/\s{2,}/g, " ");
}

function toFixedNumber(value: number, dp: number): number {
  return Number(value.toFixed(dp));
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (Array.isArray(err)) return err.join(", ");
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    const vals = Object.values(err as Record<string, unknown>)
      .flatMap((v) => (Array.isArray(v) ? v : [v]))
      .map(String)
      .filter(Boolean)
      .join(", ");
    return vals || fallback;
  }
  return fallback;
}

function labelIcon(label: string, color: string, size = 18) {
  if (label === "home")
    return <Home size={size} color={color} strokeWidth={2} />;
  if (label === "work")
    return <Briefcase size={size} color={color} strokeWidth={2} />;
  return <Star size={size} color={color} strokeWidth={2} />;
}

// ─── Saved Address Sheet ──────────────────────────────────────────────────────
interface SavedAddressSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSelect: (address: SavedAddress) => void;
}

function SavedAddressSheet({
  visible,
  title,
  onClose,
  onSelect,
}: SavedAddressSheetProps) {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    addressService.list().then((res) => {
      if (res.IsSuccess && res.Result) setAddresses(res.Result);
      setLoading(false);
    });
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={sheet.backdrop}>
        <View style={sheet.panel}>
          {/* Handle */}
          <View style={sheet.handle} />

          {/* Header */}
          <View style={sheet.header}>
            <Text style={sheet.headerTitle}>{title}</Text>
            <TouchableOpacity
              style={sheet.closeBtn}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <X size={18} color={Colors.text} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          {loading ? (
            <View style={sheet.center}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={sheet.loadingText}>Loading saved addresses…</Text>
            </View>
          ) : addresses.length === 0 ? (
            <View style={sheet.center}>
              <BookMarked
                size={32}
                color={Colors.mutedForeground}
                strokeWidth={1.5}
              />
              <Text style={sheet.emptyTitle}>No saved addresses</Text>
              <Text style={sheet.emptySubtitle}>
                Save addresses in your profile to use them here.
              </Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={sheet.list}>
              {addresses.map((addr) => (
                <TouchableOpacity
                  key={addr.id}
                  style={sheet.addressRow}
                  onPress={() => {
                    onSelect(addr);
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <View style={sheet.addrIcon}>
                    {labelIcon(addr.label, Colors.primary)}
                  </View>
                  <View style={sheet.addrCopy}>
                    <Text style={sheet.addrLabel}>
                      {addr.label.charAt(0).toUpperCase() + addr.label.slice(1)}
                      {addr.is_default ? "  ★" : ""}
                    </Text>
                    <Text style={sheet.addrLine} numberOfLines={1}>
                      {addr.address_line}
                    </Text>
                    <Text style={sheet.addrCity}>
                      {addr.city}, {addr.state}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const sheet = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  panel: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: "70%",
    paddingBottom: Spacing.xxl,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
    color: Colors.text,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  list: { marginTop: Spacing.sm },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  loadingText: { fontSize: FontSizes.sm, color: Colors.mutedForeground },
  emptyTitle: { fontSize: FontSizes.md, fontWeight: "700", color: Colors.text },
  emptySubtitle: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  addrIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  addrCopy: { flex: 1 },
  addrLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.primary,
    marginBottom: 2,
  },
  addrLine: { fontSize: FontSizes.sm, color: Colors.text },
  addrCity: { fontSize: FontSizes.xs, color: Colors.mutedForeground },
});

// ─── Chip Group ───────────────────────────────────────────────────────────────
function ChipRow({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: Array<{ label: string; value: string }>;
  selected: string;
  onSelect: (v: string) => void;
}) {
  return (
    <View style={ch.block}>
      <Text style={ch.label}>{title}</Text>
      <View style={ch.row}>
        {options.map((opt) => {
          const active = opt.value === selected;
          return (
            <TouchableOpacity
              key={opt.value}
              style={[ch.chip, active && ch.chipActive]}
              onPress={() => onSelect(opt.value)}
              activeOpacity={0.8}
            >
              <Text style={[ch.chipText, active && ch.chipTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const ch = StyleSheet.create({
  block: { marginBottom: Spacing.md },
  label: {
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
    paddingVertical: Spacing.sm + 2,
    alignItems: "center",
    backgroundColor: Colors.card,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: { fontSize: FontSizes.sm, fontWeight: "700", color: Colors.text },
  chipTextActive: { color: Colors.primary },
});

function PaymentMethodSelector({
  selected,
  onSelect,
}: {
  selected: OrderRequestPaymentMethod;
  onSelect: (v: OrderRequestPaymentMethod) => void;
}) {
  return (
    <View style={styles.paymentMethodBlock}>
      <Text style={styles.paymentMethodLabel}>Payment Method</Text>
      <View style={styles.paymentMethodList}>
        {PAYMENT_METHODS.map((method) => {
          const active = selected === method.value;
          return (
            <TouchableOpacity
              key={method.value}
              style={[
                styles.paymentMethodCard,
                active && styles.paymentMethodCardActive,
              ]}
              onPress={() => onSelect(method.value)}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.paymentMethodRadio,
                  active && styles.paymentMethodRadioActive,
                ]}
              >
                {active ? <View style={styles.paymentMethodRadioDot} /> : null}
              </View>

              <View style={styles.paymentMethodCopy}>
                <Text
                  style={[
                    styles.paymentMethodTitle,
                    active && styles.paymentMethodTitleActive,
                  ]}
                >
                  {method.label}
                </Text>
                <Text style={styles.paymentMethodHint}>{method.hint}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function CreateOrderRequestScreen() {
  const { user } = useAuth();
  const [toastRef, toast] = useToast();
  const insets = useSafeAreaInsets();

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
    paymentMethod: "cod",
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
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [savedAddressSheet, setSavedAddressSheet] = useState<{
    visible: boolean;
    target: "pickup" | "delivery";
  }>({ visible: false, target: "pickup" });

  const clearTransientState = (field: string) => {
    setEstimateResult(null);
    setErrors((currentErrors) => {
      if (
        !currentErrors[field] &&
        !field.includes("Latitude") &&
        !field.includes("Longitude")
      )
        return currentErrors;
      const next = { ...currentErrors };
      delete next[field];
      if (field === "pickupLatitude" || field === "pickupLongitude")
        delete next.pickupPin;
      if (field === "deliveryLatitude" || field === "deliveryLongitude")
        delete next.deliveryPin;
      return next;
    });
  };

  const updateFormData = (field: keyof FormState, value: string) => {
    setFormData((cur) => ({ ...cur, [field]: value }));
    clearTransientState(field);
  };

  const openMapPickerFor = (target: "pickup" | "delivery") => {
    setMapPickerTarget(target);
    setShowMapPicker(true);
  };

  // Fill form fields from a saved address
  const applySavedAddress = (
    addr: SavedAddress,
    target: "pickup" | "delivery",
  ) => {
    const locationStr = `${addr.city}, ${addr.state}`;
    if (target === "pickup") {
      setFormData((cur) => ({
        ...cur,
        pickupAddress:
          addr.address_line + (addr.landmark ? `, ${addr.landmark}` : ""),
        pickupLocation: locationStr,
        pickupLatitude: String(addr.latitude),
        pickupLongitude: String(addr.longitude),
      }));
    } else {
      setFormData((cur) => ({
        ...cur,
        deliveryAddress:
          addr.address_line + (addr.landmark ? `, ${addr.landmark}` : ""),
        deliveryLocation: locationStr,
        deliveryLatitude: String(addr.latitude),
        deliveryLongitude: String(addr.longitude),
      }));
    }
    setEstimateResult(null);
  };

  const validateForm = (mode: ValidationMode) => {
    const errs: Record<string, string> = {};
    if (!formData.pickupName.trim())
      errs.pickupName = "Pickup name is required";
    if (!formData.pickupPhone.trim())
      errs.pickupPhone = "Pickup phone is required";
    if (!formData.pickupAddress.trim())
      errs.pickupAddress = "Pickup address is required";
    if (!formData.deliveryName.trim())
      errs.deliveryName = "Delivery name is required";
    if (!formData.deliveryPhone.trim())
      errs.deliveryPhone = "Delivery phone is required";
    if (!formData.deliveryAddress.trim())
      errs.deliveryAddress = "Delivery address is required";

    const pickup = parseLocation(formData.pickupLocation);
    if (!pickup?.city || !pickup?.state)
      errs.pickupLocation = "Choose pickup city and state from the list";
    const delivery = parseLocation(formData.deliveryLocation);
    if (!delivery?.city || !delivery?.state)
      errs.deliveryLocation = "Choose delivery city and state from the list";

    if (!formData.weight.trim() || Number(formData.weight) <= 0)
      errs.weight = "Weight must be greater than 0";

    if (showOptionalFields) {
      (["length", "width", "height"] as const).forEach((f) => {
        if (formData[f].trim() && Number(formData[f]) <= 0)
          errs[f] = "Value must be greater than 0";
      });
    }

    if (mode === "submit") {
      if (!estimateResult)
        errs.estimate = "Preview the price before submitting";
      if (
        !formData.pickupLatitude.trim() ||
        isNaN(Number(formData.pickupLatitude))
      )
        errs.pickupPin = "Pin the pickup coordinates before submitting";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildPayload = (): OrderRequestCreatePayload | null => {
    const pickup = parseLocation(formData.pickupLocation);
    const delivery = parseLocation(formData.deliveryLocation);
    if (!pickup || !delivery) return null;

    const payload: OrderRequestCreatePayload = {
      pickup_name: formData.pickupName.trim(),
      pickup_phone: formData.pickupPhone.trim(),
      pickup_address: formData.pickupAddress.trim(),
      pickup_city: pickup.city,
      pickup_state: normalizeStateForApi(pickup.state),
      pickup_latitude: toFixedNumber(Number(formData.pickupLatitude), 6),
      pickup_longitude: toFixedNumber(Number(formData.pickupLongitude), 6),
      delivery_name: formData.deliveryName.trim(),
      delivery_phone: formData.deliveryPhone.trim(),
      delivery_address: formData.deliveryAddress.trim(),
      delivery_city: delivery.city,
      delivery_state: normalizeStateForApi(delivery.state),
      delivery_latitude: toFixedNumber(Number(formData.deliveryLatitude), 6),
      delivery_longitude: toFixedNumber(Number(formData.deliveryLongitude), 6),
      package_type: formData.packageType,
      weight: toFixedNumber(Number(formData.weight), 2),
      service_type: formData.serviceType,
      payment_method: formData.paymentMethod,
      estimated_price: toFixedNumber(
        Number(estimateResult?.total_price || 0),
        2,
      ),
    };

    if (formData.packageDescription.trim())
      payload.package_description = formData.packageDescription.trim();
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
    const pickup = parseLocation(formData.pickupLocation);
    const delivery = parseLocation(formData.deliveryLocation);
    if (!pickup || !delivery) {
      toast.warning("Select both pickup and delivery locations.");
      return;
    }

    setIsEstimating(true);
    setEstimateResult(null);

    const ep = {
      package_type: formData.packageType,
      weight: toFixedNumber(Number(formData.weight), 2),
      pickup_city: pickup.city,
      pickup_state: normalizeStateForApi(pickup.state),
      delivery_city: delivery.city,
      delivery_state: normalizeStateForApi(delivery.state),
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

    const response = await pricingService.estimatePrice(ep);
    setIsEstimating(false);

    if (response.IsSuccess && response.Result) {
      setEstimateResult(response.Result);
      setShowPriceModal(true);
      return;
    }
    toast.error(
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
        isNaN(Number(formData.pickupLatitude))
      ) {
        openMapPickerFor("pickup");
        toast.warning("Pin your pickup location on the map first.");
      } else if (!estimateResult) {
        toast.warning("Please preview the price first.");
      }
      return;
    }

    const payload = buildPayload();
    if (!payload) {
      toast.error("Invalid location data. Please reselect the locations.");
      return;
    }

    setIsSubmitting(true);
    const response = await orderRequestService.createOrderRequest(payload);
    setIsSubmitting(false);

    if (response.IsSuccess && response.Result) {
      toast.success(
        response.Result.message || "Request submitted successfully!",
      );
      setTimeout(() => router.back(), 1500);
      return;
    }
    toast.error(
      getErrorMessage(
        response.ErrorMessage,
        "Failed to submit the order request.",
      ),
    );
  };

  // ─── UI helpers ─────────────────────────────────────────────────────────────
  const SectionCard = ({
    icon: Icon,
    title,
    target,
    children,
  }: {
    icon: any;
    title: string;
    target: "pickup" | "delivery";
    children: React.ReactNode;
  }) => (
    <View style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.cardIconWrap}>
            <Icon size={18} color={Colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        <TouchableOpacity
          style={styles.savedAddressBtn}
          onPress={() => setSavedAddressSheet({ visible: true, target })}
          activeOpacity={0.8}
        >
          <BookMarked size={14} color={Colors.primary} strokeWidth={2} />
          <Text style={styles.savedAddressBtnText}>Use saved</Text>
        </TouchableOpacity>
      </View>
      {children}
    </View>
  );

  const MapPinTrigger = ({
    target,
    latKey,
    lngKey,
    errorKey,
  }: {
    target: "pickup" | "delivery";
    latKey: keyof FormState;
    lngKey: keyof FormState;
    errorKey: string;
  }) => {
    const hasPinned = Boolean(formData[latKey]) && Boolean(formData[lngKey]);
    return (
      <View>
        <TouchableOpacity
          style={[
            styles.smallPinBtn,
            errors[errorKey] && styles.smallPinBtnError,
          ]}
          onPress={() => openMapPickerFor(target)}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.smallPinIconWrap,
              hasPinned && styles.smallPinIconWrapDone,
            ]}
          >
            <MapPin
              size={18}
              color={hasPinned ? Colors.success : Colors.primary}
              strokeWidth={2}
            />
          </View>
        </TouchableOpacity>
        {errors[errorKey] ? (
          <Text style={styles.errorText}>{errors[errorKey]}</Text>
        ) : null}
      </View>
    );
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
        <Text style={styles.headerTitle}>Create Shipment</Text>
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
        {/* ── Pickup ─────────────────────────────────────────────────────── */}
        <SectionCard icon={Truck} title="Pickup Details" target="pickup">
          <View style={styles.row}>
            <View style={styles.half}>
              <Input
                label="Name"
                placeholder="Pickup contact"
                value={formData.pickupName}
                onChangeText={(t) => updateFormData("pickupName", t)}
                error={errors.pickupName}
              />
            </View>
            <View style={styles.half}>
              <Input
                label="Phone"
                placeholder="98XXXXXXXX"
                value={formData.pickupPhone}
                onChangeText={(t) => updateFormData("pickupPhone", t)}
                error={errors.pickupPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <Input
            label="Address"
            placeholder="Street, area, landmarks"
            value={formData.pickupAddress}
            onChangeText={(t) => updateFormData("pickupAddress", t)}
            error={errors.pickupAddress}
            multiline
            numberOfLines={2}
            style={styles.multiline}
          />

          <View style={styles.row}>
            <LocationAutocomplete
              label="Pickup"
              placeholder="City, state"
              value={formData.pickupLocation}
              onChangeText={(t) => updateFormData("pickupLocation", t)}
              error={errors.pickupLocation}
              style={{ flex: 1 }}
            />
            <View style={styles.pinWrapper}>
              <MapPinTrigger
                target="pickup"
                latKey="pickupLatitude"
                lngKey="pickupLongitude"
                errorKey="pickupPin"
              />
            </View>
          </View>
        </SectionCard>

        {/* ── Delivery ───────────────────────────────────────────────────── */}
        <SectionCard icon={Package2} title="Delivery Details" target="delivery">
          <View style={styles.row}>
            <View style={styles.half}>
              <Input
                label="Name"
                placeholder="Receiver name"
                value={formData.deliveryName}
                onChangeText={(t) => updateFormData("deliveryName", t)}
                error={errors.deliveryName}
              />
            </View>
            <View style={styles.half}>
              <Input
                label="Phone"
                placeholder="98XXXXXXXX"
                value={formData.deliveryPhone}
                onChangeText={(t) => updateFormData("deliveryPhone", t)}
                error={errors.deliveryPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <Input
            label="Address"
            placeholder="Street, area, landmarks"
            value={formData.deliveryAddress}
            onChangeText={(t) => updateFormData("deliveryAddress", t)}
            error={errors.deliveryAddress}
            multiline
            numberOfLines={2}
            style={styles.multiline}
          />

          <View style={styles.row}>
            <LocationAutocomplete
              label="Delivery"
              placeholder="City, state"
              value={formData.deliveryLocation}
              onChangeText={(t) => updateFormData("deliveryLocation", t)}
              error={errors.deliveryLocation}
              style={{ flex: 1 }}
            />
            <View style={styles.pinWrapper}>
              <MapPinTrigger
                target="delivery"
                latKey="deliveryLatitude"
                lngKey="deliveryLongitude"
                errorKey="deliveryPin"
              />
            </View>
          </View>
        </SectionCard>

        {/* ── Package Details ─────────────────────────────────────────────── */}
        <View style={styles.card}>
          <ChipRow
            title="Package Type"
            options={PACKAGE_TYPES}
            selected={formData.packageType}
            onSelect={(v) => updateFormData("packageType", v as PackageType)}
          />

          <ChipRow
            title="Service Type"
            options={SERVICE_TYPES}
            selected={formData.serviceType}
            onSelect={(v) => updateFormData("serviceType", v as ServiceType)}
          />

          <PaymentMethodSelector
            selected={formData.paymentMethod}
            onSelect={(v) => updateFormData("paymentMethod", v)}
          />

          <View style={styles.row}>
            <View style={styles.half}>
              <Input
                label="Weight (kg)"
                placeholder="e.g. 0.50"
                value={formData.weight}
                onChangeText={(t) => updateFormData("weight", t)}
                error={errors.weight}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.half}>
              <TouchableOpacity
                style={styles.optionalToggle}
                onPress={() => setShowOptionalFields((c) => !c)}
                activeOpacity={0.8}
              >
                <Text style={styles.optionalToggleLabel}>Dimensions</Text>
                {showOptionalFields ? (
                  <ChevronUp
                    size={16}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                ) : (
                  <ChevronDown
                    size={16}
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
                {(["length", "width", "height"] as const).map((dim) => (
                  <View key={dim} style={styles.third}>
                    <Input
                      label={`${dim.charAt(0).toUpperCase() + dim.slice(1)} (cm)`}
                      placeholder="0"
                      value={formData[dim]}
                      onChangeText={(t) => updateFormData(dim, t)}
                      error={errors[dim]}
                      keyboardType="decimal-pad"
                    />
                  </View>
                ))}
              </View>
              <Input
                label="Package description"
                placeholder="Optional note about the parcel"
                value={formData.packageDescription}
                onChangeText={(t) => updateFormData("packageDescription", t)}
                multiline
                numberOfLines={2}
                style={styles.multiline}
              />
            </>
          ) : null}
        </View>

        {/* ── Submit ──────────────────────────────────────────────────────── */}
        <Button
          title="Continue"
          onPress={handleEstimatePrice}
          isLoading={isEstimating}
          fullWidth
          size="lg"
        />
      </ScrollView>

      {/* Price Review Modal */}
      <Modal visible={showPriceModal} animationType="slide" transparent>
        <View style={sheet.backdrop}>
          <View
            style={[
              sheet.panel,
              {
                paddingHorizontal: Spacing.lg,
                paddingBottom: insets.bottom + Spacing.lg,
              },
            ]}
          >
            <View style={sheet.handle} />
            <Text
              style={[
                sheet.headerTitle,
                { textAlign: "center", marginBottom: Spacing.md },
              ]}
            >
              Confirm Shipment
            </Text>

            {estimateResult && (
              <View style={[styles.estimateCard, { marginBottom: Spacing.xl }]}>
                <View style={styles.estimateTop}>
                  <View style={styles.estimateIconWrap}>
                    <CheckCircle2
                      size={24}
                      color={Colors.success}
                      strokeWidth={2.5}
                    />
                  </View>
                  <View style={styles.estimateCopy}>
                    <Text
                      style={[styles.estimateLabel, { fontSize: FontSizes.sm }]}
                    >
                      Estimated fare
                    </Text>
                    <Text style={[styles.estimatePrice, { fontSize: 28 }]}>
                      NPR {estimateResult.total_price.toFixed(2)}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.estimateHint,
                    { fontSize: FontSizes.sm, marginTop: Spacing.xs },
                  ]}
                >
                  By confirming, this request will be sent to nearby courier
                  services.
                </Text>
              </View>
            )}

            <Button
              title="Confirm & Submit"
              onPress={handleSubmit}
              isLoading={isSubmitting}
              fullWidth
              size="lg"
            />
            <View style={{ height: Spacing.md }} />
            <Button
              title="Cancel"
              variant="outline"
              onPress={() => setShowPriceModal(false)}
              disabled={isSubmitting}
              fullWidth
              size="lg"
            />
          </View>
        </View>
      </Modal>

      {/* Map picker */}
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
        onConfirm={({ latitude, longitude }) => {
          if (mapPickerTarget === "pickup") {
            updateFormData("pickupLatitude", latitude.toFixed(6));
            updateFormData("pickupLongitude", longitude.toFixed(6));
          } else {
            updateFormData("deliveryLatitude", latitude.toFixed(6));
            updateFormData("deliveryLongitude", longitude.toFixed(6));
          }
          setShowMapPicker(false);
        }}
      />

      {/* Saved address bottom-sheet */}
      <SavedAddressSheet
        visible={savedAddressSheet.visible}
        title={`${savedAddressSheet.target === "pickup" ? "Pickup" : "Delivery"} — Saved Addresses`}
        onClose={() => setSavedAddressSheet((s) => ({ ...s, visible: false }))}
        onSelect={(addr) => applySavedAddress(addr, savedAddressSheet.target)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.muted },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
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
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.md },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  cardIconWrap: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: FontSizes.md, fontWeight: "700", color: Colors.text },
  savedAddressBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.primary + "30",
  },
  savedAddressBtnText: {
    fontSize: FontSizes.xs,
    fontWeight: "700",
    color: Colors.primary,
  },
  paymentMethodBlock: {
    marginBottom: Spacing.md,
  },
  paymentMethodLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  paymentMethodList: {
    gap: Spacing.xs,
  },
  paymentMethodCard: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  paymentMethodCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  paymentMethodRadio: {
    width: 20,
    height: 20,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.mutedForeground,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.card,
  },
  paymentMethodRadioActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryForeground,
  },
  paymentMethodRadioDot: {
    width: 10,
    height: 10,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
  },
  paymentMethodCopy: {
    flex: 1,
  },
  paymentMethodTitle: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
  },
  paymentMethodTitleActive: {
    color: Colors.primary,
  },
  paymentMethodHint: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
    marginTop: 2,
  },
  row: { flexDirection: "row", gap: Spacing.sm },
  half: { flex: 1 },
  third: { flex: 1 },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  mapPinTrigger: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.muted,
  },
  mapPinTriggerError: { borderColor: Colors.destructive },
  mapPinIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  mapPinIconDone: { backgroundColor: Colors.successBg },
  mapPinCopy: { flex: 1 },
  mapPinTitle: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
  },
  mapPinSubtitle: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
    marginTop: 2,
  },
  optionalToggle: {
    marginTop: 26,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.muted,
  },
  optionalToggleLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.text,
  },
  errorText: {
    fontSize: FontSizes.xs,
    color: Colors.destructive,
    fontWeight: "500",
    marginTop: 4,
  },
  estimateCard: {
    backgroundColor: Colors.successBg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.success + "40",
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  estimateTop: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  estimateIconWrap: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  estimateCopy: { flex: 1 },
  estimateLabel: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
    fontWeight: "500",
  },
  estimatePrice: {
    fontSize: FontSizes.xl,
    fontWeight: "800",
    color: Colors.success,
  },
  estimateHint: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
    lineHeight: 18,
  },
  pinWrapper: {
    width: 52,
    alignItems: "center",
    paddingTop: 22,
  },
  smallPinBtn: {
    height: 52,
    width: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.card,
  },
  smallPinBtnError: { borderColor: Colors.destructive },
  smallPinIconWrap: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  smallPinIconWrapDone: { backgroundColor: Colors.successBg },
});
