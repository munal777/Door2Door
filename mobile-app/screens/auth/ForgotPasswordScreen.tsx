/**
 * Forgot Password Screen — 3-step flow: Email → OTP → New Password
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
} from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react-native';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import { useToast } from '@/hooks/useToast';
import { BorderRadius, Colors, FontSizes, Spacing } from '@/constants/theme';

type Step = 'email' | 'otp' | 'password';

const STEPS: Step[] = ['email', 'otp', 'password'];
const STEP_LABELS = ['Email', 'Verify OTP', 'New Password'];

function getErrorMsg(error: unknown, fallback: string): string {
  if (!error) return fallback;
  if (Array.isArray(error)) return error.join(', ');
  if (typeof error === 'string') return error;
  return fallback;
}

export default function ForgotPasswordScreen() {
  const [toastRef, toast] = useToast();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const clearError = (field: string) =>
    setErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });

  const validateEmail = () => {
    if (!email) { setErrors({ email: 'Email is required' }); return false; }
    if (!/\S+@\S+\.\S+/.test(email)) { setErrors({ email: 'Enter a valid email' }); return false; }
    return true;
  };

  const validateOTP = () => {
    if (!otp) { setErrors({ otp: 'OTP is required' }); return false; }
    if (otp.length !== 6) { setErrors({ otp: 'OTP must be 6 digits' }); return false; }
    return true;
  };

  const validatePassword = () => {
    const e: Record<string, string> = {};
    if (!newPassword) e.newPassword = 'Password is required';
    else if (newPassword.length < 8) e.newPassword = 'Password must be at least 8 characters';
    if (!confirmPassword) e.confirmPassword = 'Please confirm your password';
    else if (newPassword !== confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSendOTP = async () => {
    if (!validateEmail()) return;
    setIsLoading(true);
    const response = await authService.sendOTP({ email });
    setIsLoading(false);
    if (response.IsSuccess) {
      toast.success('OTP sent to your email');
      setStep('otp');
    } else {
      toast.error(getErrorMsg(response.ErrorMessage, 'Failed to send OTP'));
    }
  };

  const handleValidateOTP = async () => {
    if (!validateOTP()) return;
    setIsLoading(true);
    const response = await authService.validateOTP({ email, otp });
    setIsLoading(false);
    if (response.IsSuccess) {
      toast.success('OTP verified');
      setStep('password');
    } else {
      toast.error(getErrorMsg(response.ErrorMessage, 'Invalid OTP. Please try again.'));
    }
  };

  const handleChangePassword = async () => {
    if (!validatePassword()) return;
    setIsLoading(true);
    const response = await authService.changePassword({ email, otp, new_password: newPassword });
    setIsLoading(false);
    if (response.IsSuccess) {
      toast.success('Password changed successfully!');
      setTimeout(() => router.replace('/auth/login' as any), 1500);
    } else {
      toast.error(getErrorMsg(response.ErrorMessage, 'Failed to change password'));
    }
  };

  const handleResendOTP = async () => {
    setIsLoading(true);
    const response = await authService.sendOTP({ email });
    setIsLoading(false);
    if (response.IsSuccess) {
      toast.info('OTP resent to your email');
    } else {
      toast.error('Failed to resend OTP. Please try again.');
    }
  };

  const currentStepIndex = STEPS.indexOf(step);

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
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            {step === 'email' && 'Enter your email to receive a verification code'}
            {step === 'otp' && `We sent a 6-digit code to ${email}`}
            {step === 'password' && 'Create a strong new password'}
          </Text>
        </View>

        {/* Step indicator */}
        <View style={styles.stepRow}>
          {STEPS.map((s, idx) => {
            const done = idx < currentStepIndex;
            const active = idx === currentStepIndex;
            return (
              <React.Fragment key={s}>
                <View style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      active && styles.stepCircleActive,
                      done && styles.stepCircleDone,
                    ]}
                  >
                    {done ? (
                      <CheckCircle2 size={16} color="#FFFFFF" strokeWidth={2.5} />
                    ) : (
                      <Text style={[styles.stepNum, (active || done) && styles.stepNumActive]}>
                        {idx + 1}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      active && styles.stepLabelActive,
                      done && styles.stepLabelDone,
                    ]}
                    numberOfLines={1}
                  >
                    {STEP_LABELS[idx]}
                  </Text>
                </View>
                {idx < STEPS.length - 1 ? (
                  <View
                    style={[
                      styles.stepLine,
                      idx < currentStepIndex && styles.stepLineDone,
                    ]}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>

        {/* Form card */}
        <View style={styles.card}>
          {step === 'email' && (
            <>
              <Input
                label="Email address"
                placeholder="you@example.com"
                value={email}
                onChangeText={(t) => { setEmail(t); clearError('email'); }}
                error={errors.email}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                leftIcon={<Mail size={16} color={Colors.mutedForeground} strokeWidth={2} />}
              />
              <Button title="Send OTP" onPress={handleSendOTP} isLoading={isLoading} fullWidth size="lg" />
            </>
          )}

          {step === 'otp' && (
            <>
              <Input
                label="6-digit OTP"
                placeholder="Enter code from email"
                value={otp}
                onChangeText={(t) => { setOtp(t); clearError('otp'); }}
                error={errors.otp}
                keyboardType="number-pad"
                maxLength={6}
                leftIcon={<KeyRound size={16} color={Colors.mutedForeground} strokeWidth={2} />}
              />
              <Button title="Verify OTP" onPress={handleValidateOTP} isLoading={isLoading} fullWidth size="lg" />
              <TouchableOpacity style={styles.resend} onPress={handleResendOTP} disabled={isLoading} activeOpacity={0.7}>
                <Text style={styles.resendText}>Didn't receive it? Resend OTP</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 'password' && (
            <>
              <Input
                label="New password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChangeText={(t) => { setNewPassword(t); clearError('newPassword'); }}
                error={errors.newPassword}
                isPassword
                autoCapitalize="none"
                leftIcon={<Lock size={16} color={Colors.mutedForeground} strokeWidth={2} />}
              />
              <Input
                label="Confirm password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChangeText={(t) => { setConfirmPassword(t); clearError('confirmPassword'); }}
                error={errors.confirmPassword}
                isPassword
                autoCapitalize="none"
                leftIcon={<Lock size={16} color={Colors.mutedForeground} strokeWidth={2} />}
              />
              <Button title="Reset Password" onPress={handleChangePassword} isLoading={isLoading} fullWidth size="lg" />
            </>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Remember your password? </Text>
          <TouchableOpacity onPress={() => router.replace('/auth/login' as any)} activeOpacity={0.7}>
            <Text style={styles.footerLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { flexGrow: 1, paddingBottom: Spacing.xxl },
  header: {
    alignItems: 'center',
    paddingTop: Spacing.xxl * 1.2,
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  title: {
    fontSize: FontSizes['2xl'],
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 20,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  stepItem: {
    alignItems: 'center',
    width: 72,
    gap: Spacing.xs,
  },
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  stepCircleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepCircleDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  stepNum: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    color: Colors.mutedForeground,
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.mutedForeground,
    textAlign: 'center',
  },
  stepLabelActive: { color: Colors.primary },
  stepLabelDone: { color: Colors.success },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: Colors.border,
    marginTop: 17,
    marginHorizontal: 4,
  },
  stepLineDone: { backgroundColor: Colors.success },
  card: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  resend: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  resendText: {
    fontSize: FontSizes.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  footerText: { fontSize: FontSizes.md, color: Colors.mutedForeground },
  footerLink: { fontSize: FontSizes.md, fontWeight: '700', color: Colors.primary },
});
