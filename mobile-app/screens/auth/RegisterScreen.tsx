/**
 * Register Screen
 */

import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { router } from 'expo-router';
import { Mail, Lock, Phone, User } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import { useToast } from '@/hooks/useToast';
import { Colors, FontSizes, Spacing, BorderRadius } from '@/constants/theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [toastRef, toast] = useToast();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.firstName) newErrors.firstName = 'First name is required';
    if (!formData.lastName) newErrors.lastName = 'Last name is required';
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    if (!formData.phoneNumber) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\+?[\d\s\-()]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Phone number is invalid';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;
    setIsLoading(true);
    const result = await register({
      email: formData.email,
      password: formData.password,
      confirm_password: formData.confirmPassword,
      first_name: formData.firstName,
      last_name: formData.lastName,
      phone_number: formData.phoneNumber,
    });
    setIsLoading(false);

    if (result.success) {
      toast.success('Account created! Please sign in.');
      setTimeout(() => router.replace('/auth/login' as any), 1500);
    } else {
      toast.error(result.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Toast ref={toastRef} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Image source={require('@/assets/logo.png')} style={styles.brandLogo} />
          </View>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join Door2Door today</Text>
        </View>

        {/* Form card */}
        <View style={styles.card}>
          {/* Name row */}
          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Input
                label="First name"
                placeholder="John"
                value={formData.firstName}
                onChangeText={(t) => updateFormData('firstName', t)}
                error={errors.firstName}
                autoCapitalize="words"
                leftIcon={<User size={16} color={Colors.mutedForeground} strokeWidth={2} />}
              />
            </View>
            <View style={styles.halfWidth}>
              <Input
                label="Last name"
                placeholder="Doe"
                value={formData.lastName}
                onChangeText={(t) => updateFormData('lastName', t)}
                error={errors.lastName}
                autoCapitalize="words"
              />
            </View>
          </View>

          <Input
            label="Email address"
            placeholder="you@example.com"
            value={formData.email}
            onChangeText={(t) => updateFormData('email', t)}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            leftIcon={<Mail size={16} color={Colors.mutedForeground} strokeWidth={2} />}
          />

          <Input
            label="Phone number"
            placeholder="+977 98XXXXXXXX"
            value={formData.phoneNumber}
            onChangeText={(t) => updateFormData('phoneNumber', t)}
            error={errors.phoneNumber}
            keyboardType="phone-pad"
            autoComplete="tel"
            leftIcon={<Phone size={16} color={Colors.mutedForeground} strokeWidth={2} />}
          />

          <Input
            label="Password"
            placeholder="At least 8 characters"
            value={formData.password}
            onChangeText={(t) => updateFormData('password', t)}
            error={errors.password}
            isPassword
            autoCapitalize="none"
            leftIcon={<Lock size={16} color={Colors.mutedForeground} strokeWidth={2} />}
          />

          <Input
            label="Confirm password"
            placeholder="Re-enter your password"
            value={formData.confirmPassword}
            onChangeText={(t) => updateFormData('confirmPassword', t)}
            error={errors.confirmPassword}
            isPassword
            autoCapitalize="none"
            leftIcon={<Lock size={16} color={Colors.mutedForeground} strokeWidth={2} />}
          />

          <Button
            title="Create Account"
            onPress={handleRegister}
            isLoading={isLoading}
            fullWidth
            size="lg"
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace('/auth/login' as any)} activeOpacity={0.7}>
            <Text style={styles.footerLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.xxl * 1.2,
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  brandLogo: {
    height: 48,
    width: 200,
    resizeMode: 'contain',
  },
  title: {
    fontSize: FontSizes['2xl'],
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSizes.md,
    color: Colors.mutedForeground,
    textAlign: 'center',
  },
  card: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  halfWidth: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  footerText: {
    fontSize: FontSizes.md,
    color: Colors.mutedForeground,
  },
  footerLink: {
    fontSize: FontSizes.md,
    fontWeight: '700',
    color: Colors.primary,
  },
});
