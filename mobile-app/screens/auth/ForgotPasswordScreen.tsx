/**
 * Forgot Password Screen
 * 3-step password reset flow: Send OTP → Validate OTP → Set New Password
 */

import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { authService } from "@/services/auth.service";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";

type Step = "email" | "otp" | "password";

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{
    email?: string;
    otp?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = () => {
    if (!email) {
      setErrors({ email: "Email is required" });
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setErrors({ email: "Email is invalid" });
      return false;
    }
    return true;
  };

  const validateOTP = () => {
    if (!otp) {
      setErrors({ otp: "OTP is required" });
      return false;
    }
    if (otp.length !== 6) {
      setErrors({ otp: "OTP must be 6 digits" });
      return false;
    }
    return true;
  };

  const validatePassword = () => {
    const newErrors: {
      newPassword?: string;
      confirmPassword?: string;
    } = {};

    if (!newPassword) {
      newErrors.newPassword = "Password is required";
    } else if (newPassword.length < 8) {
      newErrors.newPassword = "Password must be at least 8 characters";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOTP = async () => {
    if (!validateEmail()) return;

    setIsLoading(true);
    const response = await authService.sendOTP({ email });
    setIsLoading(false);

    if (response.IsSuccess) {
      Alert.alert("Success", "OTP sent to your email");
      setStep("otp");
    } else {
      const errorMsg = Array.isArray(response.ErrorMessage)
        ? response.ErrorMessage.join(", ")
        : "Failed to send OTP";
      Alert.alert("Error", errorMsg);
    }
  };

  const handleValidateOTP = async () => {
    if (!validateOTP()) return;

    setIsLoading(true);
    const response = await authService.validateOTP({ email, otp });
    setIsLoading(false);

    if (response.IsSuccess) {
      Alert.alert("Success", "OTP verified successfully");
      setStep("password");
    } else {
      const errorMsg = Array.isArray(response.ErrorMessage)
        ? response.ErrorMessage.join(", ")
        : "Invalid OTP";
      Alert.alert("Error", errorMsg);
    }
  };

  const handleChangePassword = async () => {
    if (!validatePassword()) return;

    setIsLoading(true);
    const response = await authService.changePassword({
      email,
      otp,
      new_password: newPassword,
    });
    setIsLoading(false);

    if (response.IsSuccess) {
      Alert.alert("Success", "Password changed successfully", [
        {
          text: "OK",
          onPress: () => router.replace("/auth/login" as any),
        },
      ]);
    } else {
      const errorMsg = Array.isArray(response.ErrorMessage)
        ? response.ErrorMessage.join(", ")
        : "Failed to change password";
      Alert.alert("Error", errorMsg);
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    const response = await authService.sendOTP({ email });
    setIsLoading(false);

    if (response.IsSuccess) {
      Alert.alert("Success", "OTP resent to your email");
    } else {
      Alert.alert("Error", "Failed to resend OTP");
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      <View style={styles.stepItem}>
        <View
          style={[
            styles.stepCircle,
            {
              backgroundColor:
                step === "email" ? Colors.primary : Colors.secondary,
            },
          ]}
        >
          <Text
            style={[
              styles.stepNumber,
              { color: step === "email" ? "white" : Colors.mutedForeground },
            ]}
          >
            1
          </Text>
        </View>
        <Text style={[styles.stepLabel, { color: Colors.mutedForeground }]}>
          Email
        </Text>
      </View>

      <View
        style={[
          styles.stepLine,
          {
            backgroundColor:
              step === "otp" || step === "password"
                ? Colors.primary
                : Colors.border,
          },
        ]}
      />

      <View style={styles.stepItem}>
        <View
          style={[
            styles.stepCircle,
            {
              backgroundColor:
                step === "otp" ? Colors.primary : Colors.secondary,
            },
          ]}
        >
          <Text
            style={[
              styles.stepNumber,
              { color: step === "otp" ? "white" : Colors.mutedForeground },
            ]}
          >
            2
          </Text>
        </View>
        <Text style={[styles.stepLabel, { color: Colors.mutedForeground }]}>
          Verify OTP
        </Text>
      </View>

      <View
        style={[
          styles.stepLine,
          {
            backgroundColor:
              step === "password" ? Colors.primary : Colors.border,
          },
        ]}
      />

      <View style={styles.stepItem}>
        <View
          style={[
            styles.stepCircle,
            {
              backgroundColor:
                step === "password" ? Colors.primary : Colors.secondary,
            },
          ]}
        >
          <Text
            style={[
              styles.stepNumber,
              {
                color: step === "password" ? "white" : Colors.mutedForeground,
              },
            ]}
          >
            3
          </Text>
        </View>
        <Text style={[styles.stepLabel, { color: Colors.mutedForeground }]}>
          New Password
        </Text>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: Colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: Colors.text }]}>
              Reset Password
            </Text>
            <Text style={[styles.subtitle, { color: Colors.mutedForeground }]}>
              {step === "email" &&
                "Enter your email to receive a verification code"}
              {step === "otp" && "Enter the 6-digit code sent to your email"}
              {step === "password" && "Create a new password for your account"}
            </Text>
          </View>

          {/* Step Indicator */}
          {renderStepIndicator()}

          {/* Form */}
          <View style={styles.form}>
            {step === "email" && (
              <>
                <Input
                  label="Email"
                  placeholder="Enter your email"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (errors.email) setErrors({ ...errors, email: "" });
                  }}
                  error={errors.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />

                <Button
                  title="Send OTP"
                  onPress={handleSendOTP}
                  isLoading={isLoading}
                  fullWidth
                />
              </>
            )}

            {step === "otp" && (
              <>
                <Input
                  label="OTP Code"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChangeText={(text) => {
                    setOtp(text);
                    if (errors.otp) setErrors({ ...errors, otp: "" });
                  }}
                  error={errors.otp}
                  keyboardType="number-pad"
                  maxLength={6}
                />

                <Button
                  title="Verify OTP"
                  onPress={handleValidateOTP}
                  isLoading={isLoading}
                  fullWidth
                />

                <TouchableOpacity
                  style={styles.resendButton}
                  onPress={handleResendOTP}
                  disabled={isLoading}
                >
                  <Text style={[styles.resendText, { color: Colors.primary }]}>
                    Resend OTP
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {step === "password" && (
              <>
                <Input
                  label="New Password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    if (errors.newPassword)
                      setErrors({ ...errors, newPassword: "" });
                  }}
                  error={errors.newPassword}
                  isPassword
                  autoCapitalize="none"
                />

                <Input
                  label="Confirm Password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    if (errors.confirmPassword)
                      setErrors({ ...errors, confirmPassword: "" });
                  }}
                  error={errors.confirmPassword}
                  isPassword
                  autoCapitalize="none"
                />

                <Button
                  title="Reset Password"
                  onPress={handleChangePassword}
                  isLoading={isLoading}
                  fullWidth
                />
              </>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text
              style={[styles.footerText, { color: Colors.mutedForeground }]}
            >
              Remember your password?{" "}
            </Text>
            <TouchableOpacity
              onPress={() => router.replace("/auth/login" as any)}
            >
              <Text style={[styles.footerLink, { color: Colors.primary }]}>
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: "center",
  },
  header: {
    marginBottom: Spacing.xl,
    alignItems: "center",
  },
  title: {
    fontSize: FontSizes["2xl"],
    fontWeight: "bold",
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    fontSize: FontSizes.sm,
    textAlign: "center",
    lineHeight: 20,
  },
  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  stepItem: {
    alignItems: "center",
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  stepNumber: {
    fontSize: FontSizes.md,
    fontWeight: "600",
  },
  stepLabel: {
    fontSize: FontSizes.xs,
  },
  stepLine: {
    width: 60,
    height: 2,
    marginHorizontal: Spacing.xs,
    marginBottom: 24,
  },
  form: {
    marginBottom: Spacing.xl,
  },
  resendButton: {
    alignItems: "center",
    marginTop: Spacing.md,
  },
  resendText: {
    fontSize: FontSizes.sm,
    fontWeight: "500",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  footerText: {
    fontSize: FontSizes.sm,
  },
  footerLink: {
    fontSize: FontSizes.sm,
    fontWeight: "600",
  },
});
