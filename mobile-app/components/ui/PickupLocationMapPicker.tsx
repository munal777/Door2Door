import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  FlatList,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, Region } from "react-native-maps";
import * as Location from "expo-location";
import Constants from "expo-constants";
import { ArrowLeft, Crosshair, Search, MapPin } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

interface PickupLocationMapPickerProps {
  visible: boolean;
  initialLatitude?: number;
  initialLongitude?: number;
  title?: string;
  confirmButtonTitle?: string;
  pinRequiredMessage?: string;
  onClose: () => void;
  onConfirm: (data: { latitude: number; longitude: number; city?: string; state?: string }) => void;
  onError?: (msg: string) => void;
}

interface PlaceSuggestion {
  place_id: string;
  description: string;
}

const DEFAULT_REGION: Region = {
  latitude: 27.7172,
  longitude: 85.324,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export function PickupLocationMapPicker({
  visible,
  initialLatitude,
  initialLongitude,
  title = "Pin Pickup Location",
  confirmButtonTitle = "Confirm Pin",
  pinRequiredMessage = "Tap on the map to choose location.",
  onClose,
  onConfirm,
  onError,
}: PickupLocationMapPickerProps) {
  const googleMapsApiKey =
    (Constants.expoConfig?.extra as { googleMapsApiKey?: string } | undefined)
      ?.googleMapsApiKey ?? "";

  const [selectedLatitude, setSelectedLatitude] = useState<number | null>(null);
  const [selectedLongitude, setSelectedLongitude] = useState<number | null>(
    null,
  );
  const [selectedCity, setSelectedCity] = useState<string | undefined>(
    undefined,
  );
  const [selectedState, setSelectedState] = useState<string | undefined>(
    undefined,
  );
  const [isResolving, setIsResolving] = useState(false);
  const [isLoadingCurrentLocation, setIsLoadingCurrentLocation] =
    useState(false);
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeSuggestions, setPlaceSuggestions] = useState<PlaceSuggestion[]>(
    [],
  );
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [mapRegion, setMapRegion] = useState<Region>(DEFAULT_REGION);
  const geocodeDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (geocodeDebounceRef.current) clearTimeout(geocodeDebounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;

    setPlaceQuery("");
    setPlaceSuggestions([]);

    if (
      typeof initialLatitude === "number" &&
      typeof initialLongitude === "number"
    ) {
      setSelectedLatitude(initialLatitude);
      setSelectedLongitude(initialLongitude);
      setMapRegion({
        latitude: initialLatitude,
        longitude: initialLongitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      void resolveAddressFromCoordinates(initialLatitude, initialLongitude);
      return;
    }

    setSelectedLatitude(null);
    setSelectedLongitude(null);
    setSelectedCity(undefined);
    setSelectedState(undefined);
    void requestCurrentLocation(false);
  }, [visible, initialLatitude, initialLongitude]);

  useEffect(() => {
    if (!visible) return;

    const normalizedQuery = placeQuery.trim();
    if (!normalizedQuery || normalizedQuery.length < 2 || !googleMapsApiKey) {
      setPlaceSuggestions([]);
      return;
    }

    const debounce = setTimeout(async () => {
      try {
        setIsSearchingPlaces(true);

        const response = await fetch(
          `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
            normalizedQuery,
          )}&key=${googleMapsApiKey}`,
        );

        const data = (await response.json()) as {
          status?: string;
          predictions?: { place_id: string; description: string }[];
        };

        if (data.status === "OK" && Array.isArray(data.predictions)) {
          setPlaceSuggestions(
            data.predictions.map((prediction) => ({
              place_id: prediction.place_id,
              description: prediction.description,
            })),
          );
          return;
        }

        setPlaceSuggestions([]);
      } catch {
        setPlaceSuggestions([]);
      } finally {
        setIsSearchingPlaces(false);
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [placeQuery, visible, googleMapsApiKey]);

  const selectedLabel = useMemo(() => {
    if (selectedCity && selectedState)
      return `${selectedCity}, ${selectedState}`;
    if (selectedCity) return selectedCity;
    return "";
  }, [selectedCity, selectedState]);

  const resolveAddressFromCoordinates = async (
    latitude: number,
    longitude: number,
  ) => {
    try {
      setIsResolving(true);

      if (googleMapsApiKey) {
        const response = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${googleMapsApiKey}`,
        );
        const data = (await response.json()) as {
          results?: {
            address_components?: {
              long_name: string;
              types: string[];
            }[];
          }[];
          status?: string;
        };

        if (data.status === "OK" && data.results?.length) {
          const addressComponents = data.results[0].address_components ?? [];

          const cityComponent =
            addressComponents.find((component) =>
              component.types.includes("locality"),
            ) ||
            addressComponents.find((component) =>
              component.types.includes("administrative_area_level_2"),
            ) ||
            addressComponents.find((component) =>
              component.types.includes("sublocality"),
            );

          const stateComponent =
            addressComponents.find((component) =>
              component.types.includes("administrative_area_level_1"),
            ) ||
            addressComponents.find((component) =>
              component.types.includes("country"),
            );

          setSelectedCity(cityComponent?.long_name);
          setSelectedState(stateComponent?.long_name);
          return;
        }
      }

      const fallbackResult = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      const topResult = fallbackResult[0];
      setSelectedCity(
        topResult?.city ||
          topResult?.district ||
          topResult?.subregion ||
          undefined,
      );
      setSelectedState(topResult?.region || topResult?.country || undefined);
    } catch {
      setSelectedCity(undefined);
      setSelectedState(undefined);
    } finally {
      setIsResolving(false);
    }
  };

  const requestCurrentLocation = async (showErrors = true) => {
    try {
      setIsLoadingCurrentLocation(true);
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        if (showErrors && onError) {
          onError("Location permission required to use current location.");
        } else {
          setMapRegion(DEFAULT_REGION);
        }
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      setSelectedLatitude(latitude);
      setSelectedLongitude(longitude);
      setMapRegion({
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });

      await resolveAddressFromCoordinates(latitude, longitude);
    } catch {
      if (showErrors && onError) {
        onError("Unable to access location. Please select manually.");
      } else {
        setMapRegion(DEFAULT_REGION);
      }
    } finally {
      setIsLoadingCurrentLocation(false);
    }
  };

  const handleRegionChangeComplete = (region: Region) => {
    setMapRegion(region);
    setSelectedLatitude(region.latitude);
    setSelectedLongitude(region.longitude);

    if (geocodeDebounceRef.current) clearTimeout(geocodeDebounceRef.current);
    geocodeDebounceRef.current = setTimeout(() => {
      void resolveAddressFromCoordinates(region.latitude, region.longitude);
    }, 400); // Wait 400ms after panning stops before geocoding
  };

  const handleConfirm = () => {
    if (selectedLatitude === null || selectedLongitude === null) {
      if (onError) onError(pinRequiredMessage);
      return;
    }

    onConfirm({
      latitude: selectedLatitude,
      longitude: selectedLongitude,
      city: selectedCity,
      state: selectedState,
    });
  };

  const handleSelectSuggestion = async (suggestion: PlaceSuggestion) => {
    if (!googleMapsApiKey) {
      if (onError) onError("Google Maps API key is missing for Places search.");
      return;
    }

    try {
      setIsSearchingPlaces(true);

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
          suggestion.place_id,
        )}&fields=geometry,address_component&key=${googleMapsApiKey}`,
      );

      const data = (await response.json()) as {
        status?: string;
        result?: {
          geometry?: { location?: { lat: number; lng: number } };
          address_components?: {
            long_name: string;
            types: string[];
          }[];
        };
      };

      const location = data.result?.geometry?.location;
      if (data.status !== "OK" || !location) {
        if (onError) onError("Location not found. Unable to pin the selected place.");
        return;
      }

      const latitude = location.lat;
      const longitude = location.lng;

      setSelectedLatitude(latitude);
      setSelectedLongitude(longitude);
      setMapRegion({
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });

      const addressComponents = data.result?.address_components ?? [];
      const cityComponent =
        addressComponents.find((component) =>
          component.types.includes("locality"),
        ) ||
        addressComponents.find((component) =>
          component.types.includes("administrative_area_level_2"),
        ) ||
        addressComponents.find((component) =>
          component.types.includes("sublocality"),
        );

      const stateComponent =
        addressComponents.find((component) =>
          component.types.includes("administrative_area_level_1"),
        ) ||
        addressComponents.find((component) =>
          component.types.includes("country"),
        );

      setSelectedCity(cityComponent?.long_name);
      setSelectedState(stateComponent?.long_name);

      setPlaceQuery(suggestion.description);
      setPlaceSuggestions([]);
    } catch {
      if (onError) onError("Unable to search this place.");
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: Colors.background }]}>
        <View
          style={[
            styles.header,
            {
              backgroundColor: Colors.background,
              borderBottomColor: Colors.border,
            },
          ]}
        >
          <TouchableOpacity style={styles.headerButton} onPress={onClose}>
            <ArrowLeft size={22} color={Colors.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={styles.headerButton} />
        </View>

        <View style={[styles.searchWrap, { backgroundColor: Colors.card }]}>
          <View
            style={[
              styles.searchInputWrap,
              {
                borderColor: Colors.border,
                backgroundColor: Colors.background,
              },
            ]}
          >
            <Search
              size={16}
              color={Colors.mutedForeground}
              strokeWidth={2.2}
            />
            <TextInput
              style={[styles.searchInput, { color: Colors.text }]}
              placeholder="Search place to pin"
              placeholderTextColor={Colors.mutedForeground}
              value={placeQuery}
              onChangeText={setPlaceQuery}
            />
            {isSearchingPlaces ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : null}
          </View>

          <Text style={[styles.searchHint, { color: Colors.mutedForeground }]}>
            Search above or tap on map. Use the location icon on map to pin your
            current location.
          </Text>

          {placeSuggestions.length > 0 ? (
            <View
              style={[
                styles.suggestions,
                { backgroundColor: Colors.card, borderColor: Colors.border },
              ]}
            >
              <FlatList
                data={placeSuggestions}
                keyExtractor={(item) => item.place_id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.suggestionItem}
                    activeOpacity={0.7}
                    onPress={() => handleSelectSuggestion(item)}
                  >
                    <Text
                      style={[styles.suggestionText, { color: Colors.text }]}
                    >
                      {item.description}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.mapWrap}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={mapRegion}
            region={mapRegion}
            onRegionChangeComplete={handleRegionChangeComplete}
            showsUserLocation={false} 
          />

          {/* Fixed center pin */}
          <View pointerEvents="none" style={styles.centerPinWrap}>
            <View style={styles.customMarker}>
              <MapPin size={22} color="#FFF" strokeWidth={2.5} />
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.mapLocationButton,
              {
                backgroundColor: Colors.card,
                borderColor: Colors.border,
                opacity: isLoadingCurrentLocation ? 0.8 : 1,
              },
            ]}
            onPress={() => void requestCurrentLocation()}
            activeOpacity={0.85}
            disabled={isLoadingCurrentLocation}
          >
            {isLoadingCurrentLocation ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Crosshair size={20} color={Colors.primary} strokeWidth={2.2} />
            )}
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.footer,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <Text style={[styles.footerTitle, { color: Colors.text }]}>
            Selected Point
          </Text>
          <Text
            style={[styles.footerCoords, { color: Colors.mutedForeground }]}
          >
            {selectedLatitude !== null && selectedLongitude !== null
              ? `${selectedLatitude.toFixed(6)}, ${selectedLongitude.toFixed(6)}`
              : "Tap on map to place a pin"}
          </Text>
          {isResolving ? (
            <Text
              style={[styles.footerLocation, { color: Colors.mutedForeground }]}
            >
              Resolving address…
            </Text>
          ) : selectedLabel ? (
            <Text style={[styles.footerLocation, { color: Colors.text }]}>
              {selectedLabel}
            </Text>
          ) : null}

          <Button
            title={confirmButtonTitle}
            onPress={handleConfirm}
            fullWidth
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  centerPinWrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -20,
    marginTop: -40, // offset half the marker height so its tip is exactly in the center
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  customMarker: {
    backgroundColor: Colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  searchWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchInputWrap: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: FontSizes.sm,
  },
  searchHint: {
    marginTop: Spacing.xs,
    fontSize: FontSizes.sm,
    lineHeight: 18,
  },
  mapLocationButton: {
    position: "absolute",
    right: Spacing.md,
    bottom: Spacing.md,
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  suggestions: {
    marginTop: Spacing.xs,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    maxHeight: 180,
  },
  suggestionItem: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  suggestionText: {
    fontSize: FontSizes.sm,
  },
  footer: {
    borderTopWidth: 1,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  footerTitle: {
    fontSize: FontSizes.md,
    fontWeight: "700",
  },
  footerCoords: {
    fontSize: FontSizes.sm,
  },
  footerLocation: {
    fontSize: FontSizes.sm,
    marginBottom: Spacing.sm,
  },
});
