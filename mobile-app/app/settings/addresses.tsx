import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  ChevronRight,
  House,
  MapPin,
  Plus,
  Star,
  Trash2,
} from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import { addressService } from "@/services/address.service";
import { ApiResponse } from "@/types/api";
import {
  ADDRESS_LABEL_OPTIONS,
  AddressLabel,
  SavedAddress,
  SavedAddressPayload,
} from "@/types/address";
import {
  BorderRadius,
  Colors,
  FontSizes,
  Shadows,
  Spacing,
} from "@/constants/theme";
import { PickupLocationMapPicker } from "@/components/ui/PickupLocationMapPicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Types ────────────────────────────────────────────────────────────────────
type ScreenMode = "list" | "details";
type FormErrors = Partial<Record<keyof SavedAddressPayload, string>>;

// ─── Constants ────────────────────────────────────────────────────────────────
const EMPTY_FORM: SavedAddressPayload = {
  label: "home",
  address_line: "",
  landmark: "",
  city: "",
  state: "",
  latitude: "",
  longitude: "",
  is_default: false,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatApiError(
  error: ApiResponse["ErrorMessage"] | string | undefined,
) {
  if (!error) return "Something went wrong. Please try again.";
  if (typeof error === "string") return error;
  if (Array.isArray(error)) return error.join("\n");
  return Object.entries(error)
    .map(([field, messages]) => `${field}: ${messages.join(", ")}`)
    .join("\n");
}

function getLabelMeta(label: AddressLabel) {
  return (
    ADDRESS_LABEL_OPTIONS.find((opt) => opt.value === label) ??
    ADDRESS_LABEL_OPTIONS[0]
  );
}

function labelIcon(label: AddressLabel, color: string, size = 20) {
  if (label === "home")
    return <House size={size} color={color} strokeWidth={2.2} />;
  if (label === "work")
    return <Briefcase size={size} color={color} strokeWidth={2.2} />;
  return <Star size={size} color={color} strokeWidth={2.2} />;
}

// ─── Delete Confirmation Modal ────────────────────────────────────────────────
interface DeleteModalProps {
  visible: boolean;
  label: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function DeleteConfirmModal({
  visible,
  label,
  onCancel,
  onConfirm,
}: DeleteModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={del.backdrop}>
        <View style={del.card}>
          <View style={del.iconWrap}>
            <AlertTriangle size={28} color={Colors.error} strokeWidth={2} />
          </View>
          <Text style={del.title}>Delete {label} address?</Text>
          <Text style={del.message}>
            This saved address will be permanently removed from your account.
          </Text>
          <View style={del.actions}>
            <Button
              title="Cancel"
              variant="outline"
              onPress={onCancel}
              style={del.btn}
            />
            <Button
              title="Delete"
              variant="destructive"
              onPress={onConfirm}
              style={del.btn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const del = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    width: "90%",
    maxWidth: 320,
    alignItems: "center",
    gap: Spacing.md,
    ...Shadows.lg,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.errorBg,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: FontSizes.xl, fontWeight: "800", color: Colors.text },
  message: {
    fontSize: FontSizes.md,
    color: Colors.mutedForeground,
    textAlign: "center",
    lineHeight: 22,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
    width: "100%",
    marginTop: Spacing.xs,
  },
  btn: { flex: 1 },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function SavedAddressesScreen() {
  const router = useRouter();
  const [toastRef, toast] = useToast();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<ScreenMode>("list");
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(
    null,
  );
  const [selectedLabel, setSelectedLabel] = useState<AddressLabel>("home");
  const [isMapPickerVisible, setIsMapPickerVisible] = useState(false);
  const [formData, setFormData] = useState<SavedAddressPayload>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [deleteModal, setDeleteModal] = useState<{
    visible: boolean;
    address: SavedAddress | null;
  }>({ visible: false, address: null });

  const usedLabels = useMemo(
    () => new Set(addresses.map((a) => a.label)),
    [addresses],
  );

  const availableNewLabel = useMemo(
    () =>
      ADDRESS_LABEL_OPTIONS.find((opt) => !usedLabels.has(opt.value))?.value ??
      "other",
    [usedLabels],
  );

  const hasUnusedLabel = useMemo(
    () => ADDRESS_LABEL_OPTIONS.some((opt) => !usedLabels.has(opt.value)),
    [usedLabels],
  );

  const loadAddresses = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);

    const response = await addressService.list();
    if (response.IsSuccess) {
      setAddresses(response.Result ?? []);
      setScreenError(null);
    } else {
      setScreenError(formatApiError(response.ErrorMessage));
    }

    if (refresh) setIsRefreshing(false);
    else setIsLoading(false);
  };

  useEffect(() => {
    void loadAddresses();
  }, []);

  const beginAddressFlow = (
    label: AddressLabel,
    existingAddress?: SavedAddress,
  ) => {
    setScreenError(null);
    setFormErrors({});
    setEditingAddress(existingAddress ?? null);
    setSelectedLabel(label);

    const nextForm: SavedAddressPayload = existingAddress
      ? {
          label: existingAddress.label,
          address_line: existingAddress.address_line,
          landmark: existingAddress.landmark || "",
          city: existingAddress.city,
          state: existingAddress.state,
          latitude: String(existingAddress.latitude),
          longitude: String(existingAddress.longitude),
          is_default: existingAddress.is_default,
        }
      : { ...EMPTY_FORM, label, is_default: addresses.length === 0 };

    setFormData(nextForm);
    setIsMapPickerVisible(true);
  };

  const handleMapConfirm = (data: {
    latitude: number;
    longitude: number;
    city?: string;
    state?: string;
  }) => {
    setIsMapPickerVisible(false);
    setFormData((cur) => ({
      ...cur,
      city: data.city || cur.city,
      state: data.state || cur.state,
      latitude: data.latitude.toFixed(6),
      longitude: data.longitude.toFixed(6),
    }));
    setMode("details");
  };

  const validateForm = () => {
    const errs: FormErrors = {};
    if (!formData.address_line.trim())
      errs.address_line = "Address details are required.";
    if (!formData.city.trim()) errs.city = "City is required.";
    if (!formData.state.trim()) errs.state = "State is required.";

    const dup = addresses.find(
      (a) => a.label === formData.label && a.id !== editingAddress?.id,
    );
    if (dup)
      errs.label = `${getLabelMeta(formData.label).label} address is already saved.`;

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitAddress = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);

    const payload: SavedAddressPayload = {
      ...formData,
      address_line: formData.address_line.trim(),
      landmark: formData.landmark.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      label: selectedLabel,
    };

    const response = editingAddress
      ? await addressService.update(editingAddress.id, payload)
      : await addressService.create(payload);

    if (response.IsSuccess) {
      setMode("list");
      setEditingAddress(null);
      setFormData(EMPTY_FORM);
      await loadAddresses();
      setIsSubmitting(false);
      toast.success(editingAddress ? "Address updated!" : "Address saved!");
      return;
    }

    const msg = formatApiError(response.ErrorMessage);
    setScreenError(msg);
    toast.error(msg);
    setIsSubmitting(false);
  };

  const initiateDelete = (address: SavedAddress) => {
    setDeleteModal({ visible: true, address });
  };

  const confirmDelete = async () => {
    const address = deleteModal.address;
    setDeleteModal({ visible: false, address: null });
    if (!address) return;

    const response = await addressService.remove(address.id);
    if (response.IsSuccess) {
      setMode("list");
      await loadAddresses();
      toast.success("Address deleted.");
    } else {
      toast.error(formatApiError(response.ErrorMessage));
    }
  };

  const existingByLabel = useMemo(() => {
    const map = new Map<AddressLabel, SavedAddress>();
    addresses.forEach((a) => map.set(a.label, a));
    return map;
  }, [addresses]);

  // ─── DETAILS MODE ─────────────────────────────────────────────────────────
  if (mode === "details") {
    return (
      <View style={styles.fullscreen}>
        <Toast ref={toastRef} />

        {/* Header */}
        <View
          style={[styles.listHeader, { paddingTop: insets.top + Spacing.sm }]}
        >
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => setMode("list")}
            activeOpacity={0.8}
          >
            <ArrowLeft size={22} color={Colors.text} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.listHeaderTitle}>Address Details</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.detailsSheet}
          contentContainerStyle={[
            styles.detailsContent,
            { paddingBottom: insets.bottom + Spacing.xl },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Location preview */}
          <View style={styles.locationPreview}>
            <MapPin size={18} color={Colors.mutedForeground} strokeWidth={2} />
            <View style={styles.locationPreviewCopy}>
              <Text style={styles.locationPreviewTitle} numberOfLines={2}>
                Selected Location
              </Text>
              <Text style={styles.locationPreviewSub}>
                {formData.latitude}, {formData.longitude}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setIsMapPickerVisible(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.changeText}>Change Pin</Text>
            </TouchableOpacity>
          </View>

          {/* Address line */}
          <Text style={styles.fieldLabel}>Address details</Text>
          <TextInput
            style={[
              styles.largeInput,
              {
                borderColor: formErrors.address_line
                  ? Colors.destructive
                  : Colors.border,
                color: Colors.text,
              },
            ]}
            placeholder="House / Road / Block / Sector etc."
            placeholderTextColor={Colors.mutedForeground}
            value={formData.address_line}
            onChangeText={(t) => {
              setFormData((c) => ({ ...c, address_line: t }));
              setFormErrors((c) => ({ ...c, address_line: undefined }));
            }}
            multiline
          />
          {formErrors.address_line ? (
            <Text style={styles.fieldError}>{formErrors.address_line}</Text>
          ) : null}

          {/* Label pills */}
          <Text style={styles.fieldLabel}>Address Label</Text>
          <View style={styles.pillRow}>
            {ADDRESS_LABEL_OPTIONS.map((opt) => {
              const locked =
                usedLabels.has(opt.value) &&
                opt.value !== editingAddress?.label;
              const active = selectedLabel === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.pill,
                    active && styles.pillActive,
                    { opacity: locked ? 0.4 : 1 },
                  ]}
                  onPress={() => {
                    if (locked) return;
                    setSelectedLabel(opt.value);
                    setFormData((c) => ({ ...c, label: opt.value }));
                    setFormErrors((c) => ({ ...c, label: undefined }));
                  }}
                  disabled={locked}
                  activeOpacity={0.8}
                >
                  {labelIcon(
                    opt.value,
                    active ? Colors.primaryForeground : Colors.text,
                    16,
                  )}
                  <Text
                    style={[styles.pillText, active && styles.pillTextActive]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {formErrors.label ? (
            <Text style={styles.fieldError}>{formErrors.label}</Text>
          ) : null}

          {/* Landmark */}
          <Text style={styles.fieldLabel}>Landmark (optional)</Text>
          <TextInput
            style={[
              styles.textInput,
              { borderColor: Colors.border, color: Colors.text },
            ]}
            placeholder="Optional nearby landmark"
            placeholderTextColor={Colors.mutedForeground}
            value={formData.landmark}
            onChangeText={(t) => setFormData((c) => ({ ...c, landmark: t }))}
          />

          {/* City / State */}
          <View style={styles.cityStateRow}>
            <View style={styles.cityStateCol}>
              <Text style={styles.fieldLabel}>City</Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    borderColor: formErrors.city
                      ? Colors.destructive
                      : Colors.border,
                    color: Colors.text,
                  },
                ]}
                placeholder="City"
                placeholderTextColor={Colors.mutedForeground}
                value={formData.city}
                onChangeText={(t) => {
                  setFormData((c) => ({ ...c, city: t }));
                  setFormErrors((c) => ({ ...c, city: undefined }));
                }}
              />
              {formErrors.city ? (
                <Text style={styles.fieldError}>{formErrors.city}</Text>
              ) : null}
            </View>
            <View style={styles.cityStateCol}>
              <Text style={styles.fieldLabel}>State</Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    borderColor: formErrors.state
                      ? Colors.destructive
                      : Colors.border,
                    color: Colors.text,
                  },
                ]}
                placeholder="State"
                placeholderTextColor={Colors.mutedForeground}
                value={formData.state}
                onChangeText={(t) => {
                  setFormData((c) => ({ ...c, state: t }));
                  setFormErrors((c) => ({ ...c, state: undefined }));
                }}
              />
              {formErrors.state ? (
                <Text style={styles.fieldError}>{formErrors.state}</Text>
              ) : null}
            </View>
          </View>

          <View style={{ height: Spacing.lg }} />

          {/* Save button */}
          <Button
            title={editingAddress ? "Update address" : "Save address"}
            onPress={() => void submitAddress()}
            isLoading={isSubmitting}
            fullWidth
            size="lg"
          />

          {/* Delete */}
          {editingAddress ? (
            <TouchableOpacity
              style={styles.deleteRow}
              onPress={() => initiateDelete(editingAddress)}
              activeOpacity={0.8}
            >
              <Trash2 size={16} color={Colors.error} strokeWidth={2} />
              <Text style={styles.deleteText}>Delete this address</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>

        {/* Map Picker Modal */}
        <PickupLocationMapPicker
          visible={isMapPickerVisible}
          initialLatitude={
            formData.latitude ? parseFloat(formData.latitude) : undefined
          }
          initialLongitude={
            formData.longitude ? parseFloat(formData.longitude) : undefined
          }
          title="Select Location"
          confirmButtonTitle="Confirm Location"
          onClose={() => setIsMapPickerVisible(false)}
          onConfirm={handleMapConfirm}
          onError={(msg) => toast.error(msg)}
        />

        {/* Delete confirmation modal */}
        <DeleteConfirmModal
          visible={deleteModal.visible}
          label={
            deleteModal.address
              ? getLabelMeta(deleteModal.address.label).label
              : ""
          }
          onCancel={() => setDeleteModal({ visible: false, address: null })}
          onConfirm={confirmDelete}
        />
      </View>
    );
  }

  // ─── LIST MODE ────────────────────────────────────────────────────────────
  return (
    <View style={styles.fullscreen}>
      <Toast ref={toastRef} />

      {/* Header */}
      <View
        style={[styles.listHeader, { paddingTop: insets.top + Spacing.sm }]}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <ArrowLeft size={22} color={Colors.text} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.listHeaderTitle}>Saved Addresses</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadAddresses(true)}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Inline error */}
        {screenError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{screenError}</Text>
          </View>
        ) : null}

        {/* Loading */}
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            {/* Home & Work rows */}
            {(["home", "work"] as AddressLabel[]).map((label) => {
              const addr = existingByLabel.get(label);
              const meta = getLabelMeta(label);
              return (
                <TouchableOpacity
                  key={label}
                  style={styles.addressCard}
                  onPress={() => void beginAddressFlow(label, addr)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[styles.addrIcon, addr && styles.addrIconFilled]}
                  >
                    {labelIcon(
                      label,
                      addr ? Colors.primary : Colors.mutedForeground,
                    )}
                  </View>
                  <View style={styles.addrCopy}>
                    <Text style={styles.addrTitle}>{meta.label}</Text>
                    <Text style={styles.addrSubtitle} numberOfLines={1}>
                      {addr
                        ? addr.address_line
                        : `Set ${meta.label.toLowerCase()} address`}
                    </Text>
                    {addr ? (
                      <Text style={styles.addrCity} numberOfLines={1}>
                        {addr.city}, {addr.state}
                      </Text>
                    ) : null}
                  </View>
                  <ChevronRight
                    size={18}
                    color={Colors.mutedForeground}
                    strokeWidth={2}
                  />
                </TouchableOpacity>
              );
            })}

            {/* Other (if saved) */}
            {existingByLabel.get("other") ? (
              <TouchableOpacity
                style={styles.addressCard}
                onPress={() =>
                  void beginAddressFlow("other", existingByLabel.get("other"))
                }
                activeOpacity={0.85}
              >
                <View style={[styles.addrIcon, styles.addrIconFilled]}>
                  {labelIcon("other", Colors.primary)}
                </View>
                <View style={styles.addrCopy}>
                  <Text style={styles.addrTitle}>Other</Text>
                  <Text style={styles.addrSubtitle} numberOfLines={1}>
                    {existingByLabel.get("other")?.address_line}
                  </Text>
                  <Text style={styles.addrCity} numberOfLines={1}>
                    {existingByLabel.get("other")?.city},{" "}
                    {existingByLabel.get("other")?.state}
                  </Text>
                </View>
                <ChevronRight
                  size={18}
                  color={Colors.mutedForeground}
                  strokeWidth={2}
                />
              </TouchableOpacity>
            ) : null}

            {/* Add new */}
            {hasUnusedLabel ? (
              <TouchableOpacity
                style={styles.addNewCard}
                onPress={() => void beginAddressFlow(availableNewLabel)}
                activeOpacity={0.85}
              >
                <View style={styles.addNewIcon}>
                  <Plus size={20} color={Colors.primary} strokeWidth={2.5} />
                </View>
                <Text style={styles.addNewText}>Save New Address</Text>
                <ChevronRight
                  size={18}
                  color={Colors.primary}
                  strokeWidth={2}
                />
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Map Picker Modal */}
      <PickupLocationMapPicker
        visible={isMapPickerVisible}
        title="Select Location"
        confirmButtonTitle="Confirm Location"
        onClose={() => setIsMapPickerVisible(false)}
        onConfirm={handleMapConfirm}
        onError={(msg) => toast.error(msg)}
      />

      {/* Delete confirmation modal */}
      <DeleteConfirmModal
        visible={deleteModal.visible}
        label={
          deleteModal.address
            ? getLabelMeta(deleteModal.address.label).label
            : ""
        }
        onCancel={() => setDeleteModal({ visible: false, address: null })}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  fullscreen: { flex: 1, backgroundColor: Colors.muted },

  // List header
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  listHeaderTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "800",
    color: Colors.text,
  },
  listScroll: { flex: 1 },
  listContent: {
    padding: Spacing.md,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },

  // Error banner
  errorBanner: {
    backgroundColor: Colors.errorBg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.error + "40",
    padding: Spacing.md,
  },
  errorBannerText: {
    fontSize: FontSizes.sm,
    color: Colors.error,
    lineHeight: 20,
  },

  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },

  // Address cards
  addressCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  addrIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  addrIconFilled: { backgroundColor: Colors.primaryLight },
  addrCopy: { flex: 1 },
  addrTitle: {
    fontSize: FontSizes.md,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 2,
  },
  addrSubtitle: { fontSize: FontSizes.sm, color: Colors.text, opacity: 0.8 },
  addrCity: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
    marginTop: 2,
  },

  addNewCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primary + "40",
    borderStyle: "dashed",
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.md,
  },
  addNewIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  addNewText: {
    flex: 1,
    fontSize: FontSizes.md,
    fontWeight: "700",
    color: Colors.primary,
  },

  // Details mode
  detailsSheet: { flex: 1, backgroundColor: Colors.card },
  detailsContent: { padding: Spacing.lg, paddingBottom: 56, gap: Spacing.xs },

  locationPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.muted,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  locationPreviewCopy: { flex: 1 },
  locationPreviewTitle: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.text,
  },
  locationPreviewSub: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
    marginTop: 2,
  },
  changeText: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.primary,
  },

  // Form fields
  fieldLabel: {
    fontSize: FontSizes.sm,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 6,
    marginTop: Spacing.sm,
  },
  largeInput: {
    minHeight: 72,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    fontSize: FontSizes.md,
    textAlignVertical: "top",
    backgroundColor: Colors.background,
  },
  fieldError: {
    fontSize: FontSizes.xs,
    color: Colors.destructive,
    fontWeight: "500",
    marginTop: 2,
  },

  // Label pills
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.card,
  },
  pillActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  pillText: { fontSize: FontSizes.sm, fontWeight: "600", color: Colors.text },
  pillTextActive: { color: "#fff" },

  textInput: {
    height: 52,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    fontSize: FontSizes.md,
    backgroundColor: Colors.background,
  },
  cityStateRow: { flexDirection: "row", gap: Spacing.sm },
  cityStateCol: { flex: 1 },

  deleteRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  deleteText: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.error,
  },
});
