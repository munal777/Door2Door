import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { PROVIDER_GOOGLE, Region } from "react-native-maps";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Briefcase,
  ChevronRight,
  Crosshair,
  House,
  MapPin,
  Star,
  Trash2,
} from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { addressService } from "@/services/address.service";
import { ApiResponse } from "@/types/api";
import {
  ADDRESS_LABEL_OPTIONS,
  AddressLabel,
  SavedAddress,
  SavedAddressPayload,
} from "@/types/address";
import { BorderRadius, Colors, FontSizes, Spacing } from "@/constants/theme";

type ScreenMode = "list" | "map" | "details";
type FormErrors = Partial<Record<keyof SavedAddressPayload, string>>;

type ReverseGeocodeResult = {
  title: string;
  city: string;
  state: string;
};

const DEFAULT_REGION: Region = {
  latitude: 27.7172,
  longitude: 85.324,
  latitudeDelta: 0.015,
  longitudeDelta: 0.015,
};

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
    ADDRESS_LABEL_OPTIONS.find((option) => option.value === label) ??
    ADDRESS_LABEL_OPTIONS[0]
  );
}

function buildResolvedTitle(result?: Location.LocationGeocodedAddress | null) {
  if (!result) return "Selected location";

  const primary = [
    result.name,
    result.street,
    result.district,
    result.subregion,
  ].filter(Boolean);

  if (primary.length > 0) {
    return primary.join(", ");
  }

  return "Selected location";
}

function labelIcon(label: AddressLabel, color: string) {
  switch (label) {
    case "home":
      return <House size={20} color={color} strokeWidth={2.3} />;
    case "work":
      return <Briefcase size={20} color={color} strokeWidth={2.3} />;
    default:
      return <Star size={20} color={color} strokeWidth={2.3} />;
  }
}

export default function SavedAddressesScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView | null>(null);
  const geocodeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastResolvedCoordsRef = useRef<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const activeResolveIdRef = useRef(0);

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
  const [mapRegion, setMapRegion] = useState<Region>(DEFAULT_REGION);
  const [selectedCoordinates, setSelectedCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [resolvedLocation, setResolvedLocation] =
    useState<ReverseGeocodeResult>({
      title: "Move pin to set your address",
      city: "",
      state: "",
    });
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [formData, setFormData] = useState<SavedAddressPayload>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FormErrors>({});

  const usedLabels = useMemo(
    () => new Set(addresses.map((address) => address.label)),
    [addresses],
  );

  const availableNewLabel = useMemo(() => {
    return (
      ADDRESS_LABEL_OPTIONS.find((option) => !usedLabels.has(option.value))
        ?.value ?? "other"
    );
  }, [usedLabels]);

  const hasUnusedLabel = useMemo(
    () => ADDRESS_LABEL_OPTIONS.some((option) => !usedLabels.has(option.value)),
    [usedLabels],
  );

  const loadAddresses = async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    const response = await addressService.list();

    if (response.IsSuccess) {
      setAddresses(response.Result ?? []);
      setScreenError(null);
    } else {
      setScreenError(formatApiError(response.ErrorMessage));
    }

    if (refresh) {
      setIsRefreshing(false);
    } else {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAddresses();
  }, []);

  useEffect(() => {
    return () => {
      if (geocodeDebounceRef.current) {
        clearTimeout(geocodeDebounceRef.current);
      }
    };
  }, []);

  const resolveCoordinates = async (latitude: number, longitude: number) => {
    const lastCoords = lastResolvedCoordsRef.current;
    if (
      lastCoords &&
      Math.abs(lastCoords.latitude - latitude) < 0.00008 &&
      Math.abs(lastCoords.longitude - longitude) < 0.00008
    ) {
      return;
    }

    activeResolveIdRef.current += 1;
    const currentResolveId = activeResolveIdRef.current;

    setSelectedCoordinates({ latitude, longitude });
    setIsResolvingLocation(true);

    try {
      const results = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (currentResolveId !== activeResolveIdRef.current) {
        return;
      }

      const topResult = results[0] ?? null;
      lastResolvedCoordsRef.current = { latitude, longitude };

      setResolvedLocation({
        title: buildResolvedTitle(topResult),
        city:
          topResult?.city || topResult?.district || topResult?.subregion || "",
        state: topResult?.region || topResult?.country || "",
      });
    } catch {
      setResolvedLocation({
        title: "Selected location",
        city: "",
        state: "",
      });
    } finally {
      if (currentResolveId === activeResolveIdRef.current) {
        setIsResolvingLocation(false);
      }
    }
  };

  const queueResolveCoordinates = (latitude: number, longitude: number) => {
    if (geocodeDebounceRef.current) {
      clearTimeout(geocodeDebounceRef.current);
    }

    geocodeDebounceRef.current = setTimeout(() => {
      void resolveCoordinates(latitude, longitude);
    }, 260);
  };

  const requestCurrentLocation = async () => {
    try {
      setIsLocating(true);
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Location permission required",
          "Allow location access to center the map on your current position.",
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      const nextRegion = {
        latitude,
        longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      };

      setMapRegion(nextRegion);
      mapRef.current?.animateToRegion(nextRegion, 280);
      queueResolveCoordinates(latitude, longitude);
    } catch {
      Alert.alert(
        "Unable to fetch location",
        "Move the map manually to pin the address.",
      );
    } finally {
      setIsLocating(false);
    }
  };

  const beginAddressFlow = async (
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
      : {
          ...EMPTY_FORM,
          label,
          is_default: addresses.length === 0,
        };

    setFormData(nextForm);

    const latitude = existingAddress
      ? Number(existingAddress.latitude)
      : DEFAULT_REGION.latitude;
    const longitude = existingAddress
      ? Number(existingAddress.longitude)
      : DEFAULT_REGION.longitude;

    setMapRegion({
      latitude,
      longitude,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    });

    setMode("map");
    await resolveCoordinates(latitude, longitude);
  };

  const goToDetails = () => {
    if (!selectedCoordinates) {
      Alert.alert("Pin required", "Move the map to select your address first.");
      return;
    }

    setFormData((current) => ({
      ...current,
      label: selectedLabel,
      city: resolvedLocation.city || current.city,
      state: resolvedLocation.state || current.state,
      latitude: selectedCoordinates.latitude.toFixed(6),
      longitude: selectedCoordinates.longitude.toFixed(6),
    }));

    setMode("details");
  };

  const validateForm = () => {
    const nextErrors: FormErrors = {};

    if (!formData.address_line.trim()) {
      nextErrors.address_line = "Address details are required.";
    }
    if (!formData.city.trim()) {
      nextErrors.city = "City is required.";
    }
    if (!formData.state.trim()) {
      nextErrors.state = "State is required.";
    }

    const duplicate = addresses.find(
      (address) =>
        address.label === formData.label && address.id !== editingAddress?.id,
    );

    if (duplicate) {
      nextErrors.label = `${getLabelMeta(formData.label).label} address is already saved.`;
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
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
      latitude: formData.latitude,
      longitude: formData.longitude,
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
      return;
    }

    const message = formatApiError(response.ErrorMessage);
    setScreenError(message);
    Alert.alert(
      editingAddress ? "Could not update address" : "Could not save address",
      message,
    );
    setIsSubmitting(false);
  };

  const confirmDelete = (address: SavedAddress) => {
    Alert.alert(
      `Delete ${getLabelMeta(address.label).label} address?`,
      "This saved address will be removed from your account.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const response = await addressService.remove(address.id);
            if (response.IsSuccess) {
              setMode("list");
              await loadAddresses();
              return;
            }

            Alert.alert(
              "Could not delete address",
              formatApiError(response.ErrorMessage),
            );
          },
        },
      ],
    );
  };

  const handleMapRegionSettled = async (region: Region) => {
    setMapRegion(region);
    queueResolveCoordinates(region.latitude, region.longitude);
  };

  const existingByLabel = useMemo(() => {
    const entries = new Map<AddressLabel, SavedAddress>();
    addresses.forEach((address) => entries.set(address.label, address));
    return entries;
  }, [addresses]);

  if (mode === "map") {
    return (
      <View style={[styles.fullscreen, { backgroundColor: Colors.background }]}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.mapScreenMap}
          initialRegion={mapRegion}
          onRegionChangeComplete={handleMapRegionSettled}
        />

        <View pointerEvents="none" style={styles.centerPinWrap}>
          <View style={[styles.pinHead, { backgroundColor: Colors.text }]}>
            <MapPin
              size={20}
              color={Colors.primaryForeground}
              fill={Colors.primaryForeground}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.overlayBackButton, { backgroundColor: Colors.card }]}
          onPress={() => setMode("list")}
          activeOpacity={0.85}
        >
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.adjustPinChip, { backgroundColor: Colors.text }]}
          activeOpacity={0.9}
        >
          <Text style={styles.adjustPinText}>Adjust Pin</Text>
          <ChevronRight size={16} color={Colors.primaryForeground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.mapLocateButton, { backgroundColor: Colors.card }]}
          onPress={() => void requestCurrentLocation()}
          activeOpacity={0.85}
          disabled={isLocating}
        >
          {isLocating ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <Crosshair size={20} color={Colors.text} />
          )}
        </TouchableOpacity>

        <View style={[styles.bottomSheet, { backgroundColor: Colors.card }]}>
          <Text style={[styles.sheetTitle, { color: Colors.text }]}>
            Help us find you easily
          </Text>
          <Text
            style={[styles.sheetSubtitle, { color: Colors.mutedForeground }]}
          >
            Move the pin to your preferred location to save the address
          </Text>

          <View
            style={[
              styles.locationPreviewCard,
              { borderColor: Colors.border, backgroundColor: Colors.muted },
            ]}
          >
            <View style={styles.locationPreviewIcon}>
              <MapPin size={18} color={Colors.mutedForeground} />
            </View>
            <View style={styles.locationPreviewCopy}>
              <Text
                style={[styles.locationPreviewTitle, { color: Colors.text }]}
                numberOfLines={2}
              >
                {isResolvingLocation
                  ? "Resolving address..."
                  : resolvedLocation.title}
              </Text>
              <Text
                style={[
                  styles.locationPreviewMeta,
                  { color: Colors.mutedForeground },
                ]}
              >
                {resolvedLocation.city || "City pending"}
                {resolvedLocation.state ? `, ${resolvedLocation.state}` : ""}
              </Text>
            </View>
            <TouchableOpacity activeOpacity={0.8}>
              <Text style={[styles.changeText, { color: Colors.text }]}>
                Change
              </Text>
            </TouchableOpacity>
          </View>

          <Button
            title="Add address details"
            onPress={goToDetails}
            fullWidth
            style={styles.primaryCta}
          />
        </View>
      </View>
    );
  }

  if (mode === "details") {
    return (
      <View style={[styles.fullscreen, { backgroundColor: Colors.background }]}>
        <View style={styles.detailsMapWrap}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.detailsMap}
            region={mapRegion}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
          />
          <View pointerEvents="none" style={styles.detailsPinOverlay}>
            <View style={[styles.pinHead, { backgroundColor: Colors.text }]}>
              <MapPin
                size={20}
                color={Colors.primaryForeground}
                fill={Colors.primaryForeground}
              />
            </View>
          </View>
          <TouchableOpacity
            style={[styles.overlayBackButton, { backgroundColor: Colors.card }]}
            onPress={() => setMode("map")}
            activeOpacity={0.85}
          >
            <ArrowLeft size={22} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.adjustPinChip, { backgroundColor: Colors.text }]}
            onPress={() => setMode("map")}
            activeOpacity={0.9}
          >
            <Text style={styles.adjustPinText}>Adjust Pin</Text>
            <ChevronRight size={16} color={Colors.primaryForeground} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={[styles.detailsSheet, { backgroundColor: Colors.card }]}
          contentContainerStyle={styles.detailsSheetContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.detailsTitle, { color: Colors.text }]}>
            Enter delivery details
          </Text>
          <Text
            style={[styles.detailsSubtitle, { color: Colors.mutedForeground }]}
          >
            To ensure smooth pickups and deliveries
          </Text>

          <View
            style={[
              styles.locationPreviewCard,
              { borderColor: Colors.border, backgroundColor: Colors.muted },
            ]}
          >
            <View style={styles.locationPreviewIcon}>
              <MapPin size={18} color={Colors.mutedForeground} />
            </View>
            <View style={styles.locationPreviewCopy}>
              <Text
                style={[styles.locationPreviewTitle, { color: Colors.text }]}
                numberOfLines={2}
              >
                {resolvedLocation.title}
              </Text>
              <Text
                style={[
                  styles.locationPreviewMeta,
                  { color: Colors.mutedForeground },
                ]}
              >
                {formData.city || resolvedLocation.city || "City pending"}
                {formData.state || resolvedLocation.state
                  ? `, ${formData.state || resolvedLocation.state}`
                  : ""}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setMode("map")}
              activeOpacity={0.8}
            >
              <Text style={[styles.changeText, { color: Colors.text }]}>
                Change
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.inputLabel, { color: Colors.text }]}>
            Address details
          </Text>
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
            onChangeText={(text) => {
              setFormData((current) => ({ ...current, address_line: text }));
              setFormErrors((current) => ({
                ...current,
                address_line: undefined,
              }));
            }}
          />
          <Text style={[styles.helperText, { color: Colors.mutedForeground }]}>
            e.g. House 49/B, Road 7, Flat 2A, opposite of B Mall...
          </Text>
          {formErrors.address_line ? (
            <Text style={[styles.errorText, { color: Colors.destructive }]}>
              {formErrors.address_line}
            </Text>
          ) : null}

          <Text style={[styles.inputLabel, { color: Colors.text }]}>
            Address Label
          </Text>
          <View style={styles.labelPillRow}>
            {ADDRESS_LABEL_OPTIONS.map((option) => {
              const isLocked =
                usedLabels.has(option.value) &&
                option.value !== editingAddress?.label;
              const isSelected = selectedLabel === option.value;
              const activeColor = isSelected
                ? Colors.primaryForeground
                : Colors.text;

              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.labelPill,
                    {
                      backgroundColor: isSelected ? Colors.text : Colors.card,
                      borderColor: isSelected ? Colors.text : Colors.border,
                      opacity: isLocked ? 0.45 : 1,
                    },
                  ]}
                  onPress={() => {
                    if (isLocked) return;
                    setSelectedLabel(option.value);
                    setFormData((current) => ({
                      ...current,
                      label: option.value,
                    }));
                    setFormErrors((current) => ({
                      ...current,
                      label: undefined,
                    }));
                  }}
                  disabled={isLocked}
                  activeOpacity={0.85}
                >
                  {labelIcon(option.value, activeColor)}
                  <Text style={[styles.labelPillText, { color: activeColor }]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {formErrors.label ? (
            <Text style={[styles.errorText, { color: Colors.destructive }]}>
              {formErrors.label}
            </Text>
          ) : null}

          <Text style={[styles.inputLabel, { color: Colors.text }]}>
            Landmark
          </Text>
          <TextInput
            style={[
              styles.textInput,
              { borderColor: Colors.border, color: Colors.text },
            ]}
            placeholder="Optional nearby landmark"
            placeholderTextColor={Colors.mutedForeground}
            value={formData.landmark}
            onChangeText={(text) =>
              setFormData((current) => ({ ...current, landmark: text }))
            }
          />

          <View style={styles.cityStateRow}>
            <View style={styles.cityStateCol}>
              <Text style={[styles.inputLabel, { color: Colors.text }]}>
                City
              </Text>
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
                onChangeText={(text) => {
                  setFormData((current) => ({ ...current, city: text }));
                  setFormErrors((current) => ({ ...current, city: undefined }));
                }}
              />
            </View>
            <View style={styles.cityStateCol}>
              <Text style={[styles.inputLabel, { color: Colors.text }]}>
                State
              </Text>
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
                onChangeText={(text) => {
                  setFormData((current) => ({ ...current, state: text }));
                  setFormErrors((current) => ({
                    ...current,
                    state: undefined,
                  }));
                }}
              />
            </View>
          </View>
          {(formErrors.city || formErrors.state) && (
            <Text style={[styles.errorText, { color: Colors.destructive }]}>
              {formErrors.city || formErrors.state}
            </Text>
          )}

          <Text
            style={[styles.coordinateMeta, { color: Colors.mutedForeground }]}
          >
            Pinned coordinates: {formData.latitude}, {formData.longitude}
          </Text>

          <Button
            title={editingAddress ? "Update address" : "Save address"}
            onPress={() => void submitAddress()}
            isLoading={isSubmitting}
            fullWidth
            style={styles.primaryCta}
          />

          {editingAddress ? (
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => confirmDelete(editingAddress)}
              activeOpacity={0.85}
            >
              <Trash2 size={16} color={Colors.destructive} />
              <Text
                style={[styles.removeButtonText, { color: Colors.destructive }]}
              >
                Delete this address
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.fullscreen, { backgroundColor: "#F3F6FB" }]}>
      <View
        style={[
          styles.listHeader,
          { backgroundColor: Colors.card, borderBottomColor: Colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.8}>
          <ArrowLeft size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={[styles.listHeaderTitle, { color: Colors.text }]}>
          Saved Address
        </Text>
        <View style={styles.listHeaderPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadAddresses(true)}
            tintColor={Colors.primary}
          />
        }
      >
        {screenError ? (
          <View
            style={[
              styles.inlineBanner,
              { borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
            ]}
          >
            <Text
              style={[styles.inlineBannerText, { color: Colors.destructive }]}
            >
              {screenError}
            </Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            {(["home", "work"] as AddressLabel[]).map((label) => {
              const address = existingByLabel.get(label);
              const meta = getLabelMeta(label);

              return (
                <TouchableOpacity
                  key={label}
                  style={[
                    styles.addressRow,
                    {
                      backgroundColor: Colors.card,
                      borderBottomColor: Colors.border,
                    },
                  ]}
                  onPress={() => void beginAddressFlow(label, address)}
                  activeOpacity={0.85}
                >
                  <View
                    style={[
                      styles.addressRowIcon,
                      { backgroundColor: Colors.secondary },
                    ]}
                  >
                    {labelIcon(label, Colors.mutedForeground)}
                  </View>
                  <View style={styles.addressRowCopy}>
                    <Text
                      style={[styles.addressRowTitle, { color: Colors.text }]}
                    >
                      {meta.label}
                    </Text>
                    <Text
                      style={[
                        styles.addressRowSubtitle,
                        { color: Colors.mutedForeground },
                      ]}
                      numberOfLines={1}
                    >
                      {address
                        ? address.address_line
                        : `Set ${meta.label.toLowerCase()} address`}
                    </Text>
                  </View>
                  <ChevronRight size={22} color={Colors.mutedForeground} />
                </TouchableOpacity>
              );
            })}

            {existingByLabel.get("other") ? (
              <TouchableOpacity
                style={[
                  styles.saveNewRow,
                  {
                    backgroundColor: Colors.card,
                    borderBottomColor: Colors.border,
                  },
                ]}
                onPress={() =>
                  void beginAddressFlow("other", existingByLabel.get("other"))
                }
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.newAddressIconWrap,
                    { backgroundColor: Colors.secondary },
                  ]}
                >
                  {labelIcon("other", Colors.mutedForeground)}
                </View>
                <View style={styles.addressRowCopy}>
                  <Text
                    style={[styles.addressRowTitle, { color: Colors.text }]}
                  >
                    Other
                  </Text>
                  <Text
                    style={[
                      styles.addressRowSubtitle,
                      { color: Colors.mutedForeground },
                    ]}
                    numberOfLines={1}
                  >
                    {existingByLabel.get("other")?.address_line}
                  </Text>
                </View>
                <ChevronRight size={22} color={Colors.mutedForeground} />
              </TouchableOpacity>
            ) : null}

            {hasUnusedLabel ? (
              <TouchableOpacity
                style={[
                  styles.saveNewRow,
                  {
                    backgroundColor: Colors.card,
                    borderBottomColor: Colors.border,
                  },
                ]}
                onPress={() => void beginAddressFlow(availableNewLabel)}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.newAddressIconWrap,
                    { backgroundColor: "#FEE2E2" },
                  ]}
                >
                  <MapPin
                    size={18}
                    color={Colors.destructive}
                    fill={Colors.destructive}
                  />
                </View>
                <View style={styles.addressRowCopy}>
                  <Text
                    style={[styles.addressRowTitle, { color: Colors.text }]}
                  >
                    Save New Address
                  </Text>
                </View>
                <ChevronRight size={22} color={Colors.mutedForeground} />
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fullscreen: {
    flex: 1,
  },
  listHeader: {
    height: 84,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xl,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listHeaderTitle: {
    fontSize: FontSizes.xxl,
    fontWeight: "600",
  },
  listHeaderPlaceholder: {
    width: 26,
  },
  listContent: {
    paddingTop: Spacing.md,
  },
  inlineBanner: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
  },
  inlineBannerText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
  },
  loadingState: {
    paddingTop: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: 20,
    borderBottomWidth: 1,
  },
  addressRowIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  addressRowCopy: {
    flex: 1,
  },
  addressRowTitle: {
    fontSize: FontSizes.xl,
    fontWeight: "500",
    marginBottom: 6,
  },
  addressRowSubtitle: {
    fontSize: FontSizes.lg,
  },
  saveNewRow: {
    marginTop: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: 20,
    borderBottomWidth: 1,
  },
  newAddressIconWrap: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  mapScreenMap: {
    flex: 1,
  },
  overlayBackButton: {
    position: "absolute",
    top: 56,
    left: 16,
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  adjustPinChip: {
    position: "absolute",
    top: 84,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: BorderRadius.full,
  },
  adjustPinText: {
    color: Colors.primaryForeground,
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
  centerPinWrap: {
    position: "absolute",
    top: "40%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pinHead: {
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -2,
  },
  mapLocateButton: {
    position: "absolute",
    right: 20,
    bottom: 200,
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  bottomSheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
  },
  sheetSubtitle: {
    fontSize: FontSizes.md,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  locationPreviewCard: {
    minHeight: 80,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  locationPreviewIcon: {
    marginRight: Spacing.md,
  },
  locationPreviewCopy: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  locationPreviewTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "500",
    lineHeight: 28,
  },
  locationPreviewMeta: {
    fontSize: FontSizes.sm,
    marginTop: 2,
  },
  changeText: {
    fontSize: FontSizes.md,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  primaryCta: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    minHeight: 58,
  },
  detailsMapWrap: {
    height: 330,
    position: "relative",
  },
  detailsMap: {
    flex: 1,
  },
  detailsPinOverlay: {
    position: "absolute",
    top: "42%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  detailsSheet: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -18,
  },
  detailsSheetContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: 56,
  },
  detailsTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
  },
  detailsSubtitle: {
    fontSize: FontSizes.md,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: FontSizes.xl,
    fontWeight: "700",
    marginBottom: 12,
  },
  largeInput: {
    minHeight: 74,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 18,
    fontSize: 17,
    marginBottom: 8,
  },
  helperText: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  errorText: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.md,
  },
  labelPillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: Spacing.sm,
  },
  labelPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  labelPillText: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  textInput: {
    height: 58,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 18,
    fontSize: FontSizes.md,
    marginBottom: Spacing.lg,
  },
  cityStateRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  cityStateCol: {
    flex: 1,
  },
  coordinateMeta: {
    fontSize: FontSizes.sm,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  removeButton: {
    marginTop: Spacing.lg,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  removeButtonText: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
});
