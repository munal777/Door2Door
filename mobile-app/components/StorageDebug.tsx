import React from "react";
import { View, Button, Alert, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/contexts/AuthContext";

/**
 * DEV TOOL: Storage Debug Component
 *
 * Add this temporarily to your app for debugging auth issues:
 *
 * import { StorageDebug } from '@/components/StorageDebug';
 *
 * Then in your screen:
 * <StorageDebug />
 */
export function StorageDebug() {
  const { logout } = useAuth();

  const handleClearStorage = async () => {
    try {
      await AsyncStorage.clear();
      Alert.alert(
        "Storage Cleared",
        "AsyncStorage has been cleared. Please reload the app.",
        [{ text: "OK" }],
      );
    } catch (error) {
      Alert.alert("Error", "Failed to clear storage: " + error);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      Alert.alert("Success", "Logged out and storage cleared");
    } catch (error) {
      Alert.alert("Error", "Logout failed: " + error);
    }
  };

  const handleShowStorage = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const items = await AsyncStorage.multiGet(keys);

      const storage = items.reduce(
        (acc, [key, value]) => {
          acc[key] = value;
          return acc;
        },
        {} as Record<string, string | null>,
      );

      console.log("=== AsyncStorage Contents ===");
      console.log(JSON.stringify(storage, null, 2));
      Alert.alert("Storage Logged", "Check your console for storage contents");
    } catch (error) {
      Alert.alert("Error", "Failed to read storage: " + error);
    }
  };

  if (__DEV__) {
    return (
      <View style={styles.container}>
        <Button title="🔍 Show Storage (Console)" onPress={handleShowStorage} />
        <View style={styles.spacer} />
        <Button
          title="🗑️ Clear AsyncStorage"
          onPress={handleClearStorage}
          color="#ff6b6b"
        />
        <View style={styles.spacer} />
        <Button title="🚪 Logout" onPress={handleLogout} color="#ffa500" />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
    margin: 10,
  },
  spacer: {
    height: 10,
  },
});
