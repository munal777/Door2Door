import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { profileService } from "@/services/profile.service";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function EditProfileScreen() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [toastRef, toast] = useToast();
  const insets = useSafeAreaInsets();

  const [formData, setFormData] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    phone_number: user?.phone_number || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!formData.first_name.trim())
      nextErrors.first_name = "First name is required.";
    if (!formData.last_name.trim())
      nextErrors.last_name = "Last name is required.";
    if (formData.phone_number && !/^\d+$/.test(formData.phone_number.trim())) {
      nextErrors.phone_number = "Phone number must contain only digits.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsSubmitting(true);

    const payload = {
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      phone_number: formData.phone_number.trim(),
    };

    try {
      const resp = await profileService.updateProfile(payload);
      if (resp.IsSuccess && resp.Result) {
        await updateUser(resp.Result);
        toast.success("Profile updated successfully!");
        setTimeout(() => router.back(), 1500);
      } else {
        const errorMsg = Array.isArray(resp.ErrorMessage)
          ? resp.ErrorMessage.join("\n")
          : typeof resp.ErrorMessage === "object"
            ? Object.values(resp.ErrorMessage).flat().join("\n")
            : "Failed to update profile";
        toast.error(errorMsg);
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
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
          <ArrowLeft size={22} color={Colors.text} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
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
        <Input
          label="First Name"
          value={formData.first_name}
          onChangeText={(text) => {
            setFormData((prev) => ({ ...prev, first_name: text }));
            setErrors((prev) => ({ ...prev, first_name: "" }));
          }}
          error={errors.first_name}
        />

        <Input
          label="Last Name"
          value={formData.last_name}
          onChangeText={(text) => {
            setFormData((prev) => ({ ...prev, last_name: text }));
            setErrors((prev) => ({ ...prev, last_name: "" }));
          }}
          error={errors.last_name}
        />

        <Input
          label="Phone Number"
          value={formData.phone_number}
          onChangeText={(text) => {
            setFormData((prev) => ({ ...prev, phone_number: text }));
            setErrors((prev) => ({ ...prev, phone_number: "" }));
          }}
          keyboardType="phone-pad"
          error={errors.phone_number}
        />

        <View style={styles.actionWrap}>
          <Button
            title="Save Changes"
            onPress={handleSave}
            isLoading={isSubmitting}
            fullWidth
            size="lg"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.muted },
  header: {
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
  headerTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "800",
    color: Colors.text,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  actionWrap: {
    marginTop: Spacing.lg,
  },
});
