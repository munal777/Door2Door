import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import * as Device from "expo-device";

import { apiClient } from "@/services/api.client";
import { API_CONFIG } from "@/services/api.config";
import { storage } from "@/services/storage.service";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function normalizePlatform(): "ios" | "android" | "web" | "unknown" {
  if (Platform.OS === "ios") return "ios";
  if (Platform.OS === "android") return "android";
  if (Platform.OS === "web") return "web";
  return "unknown";
}

function extractOrderNumberFromData(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;

  const payload = data as Record<string, unknown>;
  const value = payload.orderNumber;

  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function getExpoToken(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  const permission = await Notifications.getPermissionsAsync();
  let finalStatus = permission.status;

  if (finalStatus !== "granted") {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }

  if (finalStatus !== "granted") {
    return null;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#3B82F6",
    });
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  const tokenResponse = projectId
    ? await Notifications.getExpoPushTokenAsync({ projectId })
    : await Notifications.getExpoPushTokenAsync();

  return tokenResponse.data;
}

export const pushNotificationService = {
  async registerDeviceToken(): Promise<void> {
    try {
      if (!Device.isDevice) {
        console.warn("Push token skipped: requires a physical device.");
        return;
      }

      const token = await getExpoToken();
      if (!token) {
        console.warn("Push token skipped: notification permission not granted.");
        return;
      }

      // Always refresh backend registration so previously deactivated tokens reactivate.
      const cachedToken = await storage.getPushToken();
      if (cachedToken === token) {
        console.log("Push token unchanged, refreshing backend registration.");
      }

      const response = await apiClient.post(
        API_CONFIG.ENDPOINTS.REGISTER_PUSH_TOKEN,
        {
        token,
        platform: normalizePlatform(),
        },
      );

      if (!response.IsSuccess) {
        console.error(
          "Push token registration API failed:",
          response.ErrorMessage,
        );
        return;
      }

      // Cache the token after successful registration
      await storage.setPushToken(token);
      console.log("Push token registered successfully.");
    } catch (error) {
      console.error("Push token registration failed:", error);
    }
  },

  async unregisterDeviceToken(): Promise<void> {
    try {
      const response = await apiClient.delete(
        API_CONFIG.ENDPOINTS.UNREGISTER_PUSH_TOKEN,
      );

      if (!response.IsSuccess) {
        console.error(
          "Push token unregistration API failed:",
          response.ErrorMessage,
        );
        return;
      }

      // Clear the cached token after successful unregistration
      await storage.removePushToken();
      console.log("Push token unregistered successfully.");
    } catch (error) {
      console.error("Push token unregistration failed:", error);
      // Still clear the local cache even if API fails
      await storage.removePushToken();
    }
  },

  subscribeToNotificationResponses(
    onTrackOrder: (orderNumber: string) => void,
  ): () => void {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const orderNumber = extractOrderNumberFromData(
          response.notification.request.content.data,
        );

        if (!orderNumber) {
          return;
        }

        onTrackOrder(orderNumber);
      },
    );

    return () => subscription.remove();
  },

  async handleInitialNotification(
    onTrackOrder: (orderNumber: string) => void,
  ): Promise<void> {
    try {
      const response = await Notifications.getLastNotificationResponseAsync();
      if (!response) {
        return;
      }

      const orderNumber = extractOrderNumberFromData(
        response.notification.request.content.data,
      );

      if (orderNumber) {
        onTrackOrder(orderNumber);
      }
    } catch (error) {
      console.error("Initial notification handling failed:", error);
    }
  },
};
