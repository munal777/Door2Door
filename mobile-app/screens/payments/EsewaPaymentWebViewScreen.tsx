import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, BorderRadius, FontSizes, Spacing } from "@/constants/theme";
import { paymentService } from "@/services/payment.service";
import { EsewaInitPayload } from "@/types/payment";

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

function getSingleQueryParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | null {
  const rawValue = params[key];
  if (!rawValue) return null;
  return Array.isArray(rawValue) ? (rawValue[0] ?? null) : rawValue;
}

function normalizeCallbackParams(
  params: Record<string, string | string[] | undefined>,
): {
  status: "success" | "failed";
  message: string;
  transaction_uuid?: string;
  order_number?: string;
  transaction_code?: string;
} | null {
  const statusRaw = getSingleQueryParam(params, "status");
  const message = getSingleQueryParam(params, "message");
  const transactionUuid =
    getSingleQueryParam(params, "transaction_uuid") || undefined;
  const orderNumber = getSingleQueryParam(params, "order_number") || undefined;
  const transactionCode =
    getSingleQueryParam(params, "transaction_code") || undefined;

  if (!statusRaw || !message) {
    return null;
  }

  if (statusRaw !== "success" && statusRaw !== "failed") {
    return null;
  }

  return {
    status: statusRaw,
    message,
    transaction_uuid: transactionUuid,
    order_number: orderNumber,
    transaction_code: transactionCode,
  };
}

export default function EsewaPaymentWebViewScreen() {
  const { orderNumber } = useLocalSearchParams<{ orderNumber?: string }>();
  const insets = useSafeAreaInsets();

  const normalizedOrderNumber = useMemo(
    () => (typeof orderNumber === "string" ? orderNumber.trim() : ""),
    [orderNumber],
  );

  const [isInitializing, setIsInitializing] = useState(true);
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const processCallbackUrl = useCallback(
    (url: string) => {
      if (!url.startsWith(CALLBACK_URL_PREFIX)) {
        return false;
      }

      if (isInitializing) {
        return false;
      }

      const parsed = Linking.parse(url);
      const callbackParams = normalizeCallbackParams(parsed.queryParams ?? {});

      if (!callbackParams) {
        router.replace({
          pathname: "/payments/esewa/callback" as any,
          params: {
            status: "failed",
            message: "Unable to read payment callback response.",
          },
        });
        return true;
      }

      router.replace({
        pathname: "/payments/esewa/callback" as any,
        params: callbackParams,
      });
      return true;
    },
    [isInitializing],
  );

  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({ url }) => {
      processCallbackUrl(url);
    });

    return () => {
      subscription.remove();
    };
  }, [processCallbackUrl]);

  const handleShouldStartLoadWithRequest = useCallback(
    (request: WebViewNavigation) => {
      if (processCallbackUrl(request.url)) {
        return false;
      }

      return true;
    },
    [processCallbackUrl],
  );

  const handleWebViewNavigationStateChange = useCallback(
    (navState: any) => {
      // Try to process callback URL even during navigation
      if (navState.url && navState.url.startsWith(CALLBACK_URL_PREFIX)) {
        processCallbackUrl(navState.url);
      }
    },
    [processCallbackUrl],
  );

  const handleLoadEnd = useCallback(
    (event: any) => {
      const url = event.nativeEvent.url;

      if (url && url.startsWith(CALLBACK_URL_PREFIX)) {
        processCallbackUrl(url);
      }
    },
    [processCallbackUrl],
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.background }]}>
      <View
        style={[
          styles.header,
          {
            borderBottomColor: Colors.border,
            paddingTop: insets.top + Spacing.sm,
          },
        ]}
      >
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
          javaScriptEnabled
          domStorageEnabled
          onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
          onNavigationStateChange={handleWebViewNavigationStateChange}
          onLoadEnd={handleLoadEnd}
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
