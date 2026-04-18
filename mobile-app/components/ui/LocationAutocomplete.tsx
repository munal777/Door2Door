/**
 * Location Autocomplete Component
 * Provides autocomplete suggestions for location input
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
} from "react-native";
import { MapPin } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { pricingService } from "@/services/pricing.service";
import { LocationListResponse } from "@/types/pricing";

interface LocationAutocompleteProps {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  style?: StyleProp<ViewStyle>;
}

export const LocationAutocomplete: React.FC<LocationAutocompleteProps> = ({
  label,
  placeholder = "Enter location",
  value,
  onChangeText,
  error,
  style,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationListResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const fetchLocations = async () => {
      if (!value || value.length < 2) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      setIsLoading(true);
      try {
        const response = await pricingService.getLocations(value);
        if (response.IsSuccess && response.Result) {
          setSuggestions(response.Result);
          setShowSuggestions(response.Result.length > 0);
        }
      } catch (error) {
        console.error("Failed to fetch locations:", error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchLocations, 300);
    return () => clearTimeout(debounceTimer);
  }, [value]);

  const handleSelectLocation = (location: LocationListResponse) => {
    const locationString = `${location.city}, ${location.state}`;
    onChangeText(locationString);
    setShowSuggestions(false);
  };

  return (
    <View
      style={[
        styles.container,
        showSuggestions ? styles.containerActive : undefined,
        style,
      ]}
    >
      {/* Label */}
      {label && (
        <Text style={[styles.label, { color: Colors.text }]}>{label}</Text>
      )}

      {/* Input Field */}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: Colors.card,
            borderColor: error
              ? Colors.destructive
              : isFocused
                ? Colors.primary
                : Colors.border,
          },
        ]}
      >
        <MapPin
          size={20}
          color={isFocused ? Colors.primary : Colors.mutedForeground}
        />
        <TextInput
          style={[styles.input, { color: Colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={Colors.mutedForeground}
          value={value}
          onChangeText={(text) => {
            onChangeText(text);
            setShowSuggestions(true);
          }}
          onFocus={() => {
            setIsFocused(true);
            if (suggestions.length > 0) setShowSuggestions(true);
          }}
          onBlur={() => {
            setIsFocused(false);
            // Delay hiding suggestions to allow tap on suggestion
            setTimeout(() => setShowSuggestions(false), 300);
          }}
          autoCapitalize="words"
          autoCorrect={false}
        />
        {isLoading && <ActivityIndicator size="small" color={Colors.primary} />}
      </View>

      {/* Error Message */}
      {error && <Text style={styles.errorText}>{error}</Text>}

      {/* Suggestions List */}
      {showSuggestions && suggestions.length > 0 && (
        <View
          style={[
            styles.suggestionsContainer,
            { backgroundColor: Colors.card, borderColor: Colors.border },
          ]}
        >
          <ScrollView
            style={styles.suggestionsList}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
          >
            {suggestions.map((item, index) => (
              <TouchableOpacity
                key={`${item.city}-${item.state}-${index}`}
                style={styles.suggestionItem}
                onPress={() => handleSelectLocation(item)}
                activeOpacity={0.7}
              >
                <MapPin size={16} color={Colors.mutedForeground} />
                <Text style={[styles.suggestionText, { color: Colors.text }]}>
                  {item.city}, {item.state}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
    position: "relative",
    zIndex: 1,
  },
  containerActive: {
    zIndex: 2000,
    elevation: 2000,
  },
  label: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    height: 52,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: FontSizes.md,
    height: "100%",
  },
  errorText: {
    color: Colors.destructive,
    fontSize: FontSizes.sm,
    marginTop: Spacing.xs,
  },
  suggestionsContainer: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: 4,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    maxHeight: 200,
    zIndex: 1000,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  suggestionText: {
    fontSize: FontSizes.md,
    flex: 1,
  },
});
