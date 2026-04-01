import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import { ArrowLeft } from "lucide-react-native";
import { WebView } from "react-native-webview";
import { WebViewNavigation } from "react-native-webview/lib/WebViewTypes";

import { Colors, BorderRadius, FontSizes, Spacing } from "@/constants/theme";
import { paymentService } from "@/services/payment.service";
import { EsewaInitPayload, EsewaPaymentCallbackParams } from "@/types/payment";

const CALLBACK_URL_PREFIX = "mobileapp://payments/esewa/callback";

function getErrorMessage(errorMessage: unknown, fallback: string): string {
  if (!errorMessage) return fallback;

  if (Array.isArray(errorMessage)) {
    return errorMessage.join(", ");
  }

  if (typeof errorMessage === "string") {
    return errorMessage;
  }

  if (typeof errorMessage === "object") {
    const values = Object.values(errorMessage as Record<string, unknown>)
      .flatMap((value) => (Array.isArray(value) ? value : [value]))
      .map((value) => String(value))
      .filter(Boolean);

    return values.join(", ") || fallback;
  }

  return fallback;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEsewaFormHtml(
  formUrl: string,
  payload: EsewaInitPayload,
): string {
  const hiddenInputs = Object.entries(payload)
    .map(
      ([key, value]) =>
        `<input type="hidden" name="${escapeHtml(key)}" value="${escapeHtml(String(value))}" />`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>eSewa Payment</title>
  </head>
  <body>
    <form id="esewa-form" action="${escapeHtml(formUrl)}" method="POST">
      ${hiddenInputs}
    </form>
    <script>
      document.getElementById("esewa-form").submit();
    </script>
  </body>
</html>`;
}

function normalizeCallbackParams(
  params: Record<string, string | string[] | undefined>,
): EsewaPaymentCallbackParams | null {
  const statusRaw = params.status;
  const messageRaw = params.message;

  const status = Array.isArray(statusRaw) ? statusRaw[0] : statusRaw;
  const message = Array.isArray(messageRaw) ? messageRaw[0] : messageRaw;

  if (!status || !message) return null;
  if (status !== "success" && status !== "failed") return null;

  const transactionUuidRaw = params.transaction_uuid;
  const orderNumberRaw = params.order_number;

  return {
    status,
    message,
    transaction_uuid: Array.isArray(transactionUuidRaw)
      ? transactionUuidRaw[0]
      : transactionUuidRaw,
    order_number: Array.isArray(orderNumberRaw)
      ? orderNumberRaw[0]
      : orderNumberRaw,
  };
}

export default function EsewaPaymentWebViewScreen() {
  const { orderNumber } = useLocalSearchParams<{ orderNumber?: string }>();

  const normalizedOrderNumber = useMemo(
    () => (typeof orderNumber === "string" ? orderNumber.trim() : ""),
    [orderNumber],
  );

  const [isInitializing, setIsInitializing] = useState(true);
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);

  const initializePayment = useCallback(async () => {
    if (!normalizedOrderNumber) {
      setLoadError("Missing order number for payment initialization.");
      setIsInitializing(false);
      return;
    }

    setIsInitializing(true);
    setLoadError(null);
    setHtmlContent(null);

    const response = await paymentService.initEsewaPayment(
      normalizedOrderNumber,
    );

    if (
      response.IsSuccess &&
      response.Result?.esewa_payload &&
      response.Result.esewa_form_url
    ) {
      const paymentHtml = buildEsewaFormHtml(
        response.Result.esewa_form_url,
        response.Result.esewa_payload,
      );
      setHtmlContent(paymentHtml);
      setIsInitializing(false);
      return;
    }

    setLoadError(
      getErrorMessage(
        response.ErrorMessage,
        "Unable to initialize eSewa payment.",
      ),
    );
    setIsInitializing(false);
  }, [normalizedOrderNumber]);

  useEffect(() => {
    void initializePayment();
  }, [initializePayment]);

  const handlePaymentResult = useCallback(
    (callbackParams: EsewaPaymentCallbackParams) => {
      if (isCompleting) return;
      setIsCompleting(true);

      const title =
        callbackParams.status === "success"
          ? "Payment successful"
          : "Payment failed";

      Alert.alert(title, callbackParams.message, [
        {
          text: "OK",
          onPress: () => {
            router.replace("/(tabs)/shipments" as any);
          },
        },
      ]);
    },
    [isCompleting],
  );

  const handleShouldStartLoadWithRequest = useCallback(
    (request: WebViewNavigation) => {
      if (request.url.startsWith(CALLBACK_URL_PREFIX)) {
        const parsed = Linking.parse(request.url);
        const callbackParams = normalizeCallbackParams(
          parsed.queryParams ?? {},
        );

        if (!callbackParams) {
          Alert.alert(
            "Payment result",
            "Unable to read payment callback response.",
            [
              {
                text: "OK",
                onPress: () => router.replace("/(tabs)/shipments" as any),
              },
            ],
          );
          return false;
        }

        handlePaymentResult(callbackParams);
        return false;
      }

      return true;
    },
    [handlePaymentResult],
  );

  const handleWebViewNavigationStateChange = useCallback(
    (navState: any) => {
      // Navigation monitoring - deep link callbacks are handled by onShouldStartLoadWithRequest
    },
    [],
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <View style={[styles.header, { borderBottomColor: Colors.border }]}>
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: Colors.secondary }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={22} color={Colors.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: Colors.text }]}>
          Pay with eSewa
        </Text>
        <View style={styles.backButtonSpacer} />
      </View>

      {isInitializing ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={[styles.helperText, { color: Colors.mutedForeground }]}>
            Preparing eSewa checkout…
          </Text>
        </View>
      ) : null}

      {!isInitializing && loadError ? (
        <View style={styles.centerWrap}>
          <Text style={[styles.errorText, { color: Colors.destructive }]}>
            {loadError}
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: Colors.primary }]}
            onPress={() => void initializePayment()}
          >
            <Text
              style={[styles.retryText, { color: Colors.primaryForeground }]}
            >
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!isInitializing && !loadError && htmlContent ? (
        <WebView
          originWhitelist={["*"]}
          source={{ html: htmlContent }}
          onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
          onNavigationStateChange={handleWebViewNavigationStateChange}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.webLoaderWrap}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          )}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    justifyContent: "center",
    alignItems: "center",
  },
  backButtonSpacer: {
    width: 40,
    height: 40,
  },
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
  },
  centerWrap: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  helperText: {
    fontSize: FontSizes.md,
    textAlign: "center",
  },
  errorText: {
    fontSize: FontSizes.md,
    textAlign: "center",
    lineHeight: 22,
  },
  retryButton: {
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  retryText: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  webLoaderWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
