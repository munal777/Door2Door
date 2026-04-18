/**
 * Profile Screen
 */

import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  BookMarked,
  ChevronRight,
  HelpCircle,
  Lock,
  LogOut,
  Mail,
  Phone,
  Shield,
  User,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Colors, Spacing, FontSizes, BorderRadius, Shadows } from '@/constants/theme';

interface MenuItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress: () => void;
  destructive?: boolean;
}

function MenuItem({ icon, title, subtitle, onPress, destructive }: MenuItemProps) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIcon, destructive && styles.menuIconDestructive]}>
        {icon}
      </View>
      <View style={styles.menuCopy}>
        <Text style={[styles.menuTitle, destructive && styles.menuTitleDestructive]}>{title}</Text>
        {subtitle ? <Text style={styles.menuSubtitle}>{subtitle}</Text> : null}
      </View>
      <ChevronRight size={16} color={Colors.mutedForeground} strokeWidth={2} />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase();
  const fullName = `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim();
  const userRole = user?.user_type?.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? '';

  const handleLogout = async () => {
    setShowLogoutModal(false);
    await logout();
  };

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <Text style={styles.name}>{fullName}</Text>
          {userRole ? (
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{userRole}</Text>
            </View>
          ) : null}
        </View>

        {/* Account Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          <View style={styles.infoCard}>
            {[
              { Icon: User, label: 'Full Name', value: fullName },
              { Icon: Mail, label: 'Email', value: user?.email ?? '' },
              { Icon: Phone, label: 'Phone', value: user?.phone_number || 'Not provided' },
            ].map(({ Icon, label, value }, i, arr) => (
              <View key={label} style={[styles.infoRow, i < arr.length - 1 && styles.infoRowBorder]}>
                <View style={styles.infoIconWrap}>
                  <Icon size={16} color={Colors.primary} strokeWidth={2} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>{label}</Text>
                  <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.menuCard}>
            <MenuItem
              icon={<BookMarked size={18} color={Colors.primary} strokeWidth={2} />}
              title="Saved Addresses"
              subtitle="Manage your frequent locations"
              onPress={() => router.push('/settings/addresses')}
            />
            <View style={styles.menuDivider} />
            <MenuItem
              icon={<User size={18} color={Colors.primary} strokeWidth={2} />}
              title="Edit Profile"
              onPress={() => router.push('/settings/edit-profile')}
            />
            <View style={styles.menuDivider} />
            <MenuItem
              icon={<Shield size={18} color={Colors.primary} strokeWidth={2} />}
              title="Privacy & Security"
              onPress={() => {}}
            />
            <View style={styles.menuDivider} />
            <MenuItem
              icon={<HelpCircle size={18} color={Colors.primary} strokeWidth={2} />}
              title="Help & Support"
              onPress={() => {}}
            />
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <View style={styles.menuCard}>
            <MenuItem
              icon={<LogOut size={18} color={Colors.error} strokeWidth={2} />}
              title="Sign Out"
              onPress={() => setShowLogoutModal(true)}
              destructive
            />
          </View>
        </View>
      </ScrollView>

      {/* Logout confirmation modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <AlertTriangle size={28} color={Colors.warning} strokeWidth={2} />
            </View>
            <Text style={styles.modalTitle}>Sign out?</Text>
            <Text style={styles.modalMessage}>
              You'll need to sign back in to access your account.
            </Text>
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setShowLogoutModal(false)}
                style={styles.modalBtn}
              />
              <Button
                title="Sign Out"
                variant="destructive"
                onPress={handleLogout}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.muted },
  content: { paddingBottom: Spacing.xxl },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.md,
  },
  avatarWrap: {
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.primaryLight,
  },
  avatarText: {
    fontSize: FontSizes['2xl'],
    fontWeight: '800',
    color: '#FFFFFF',
  },
  name: {
    fontSize: FontSizes.xl,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  roleBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  roleText: {
    fontSize: FontSizes.xs,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.3,
  },
  section: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSizes.sm,
    fontWeight: '700',
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
    marginLeft: 4,
  },
  infoCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoIconWrap: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: FontSizes.xs, color: Colors.mutedForeground, fontWeight: '500', marginBottom: 2 },
  infoValue: { fontSize: FontSizes.sm, color: Colors.text, fontWeight: '600' },
  menuCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconDestructive: { backgroundColor: Colors.errorBg },
  menuCopy: { flex: 1 },
  menuTitle: { fontSize: FontSizes.md, fontWeight: '600', color: Colors.text },
  menuTitleDestructive: { color: Colors.error },
  menuSubtitle: { fontSize: FontSizes.xs, color: Colors.mutedForeground, marginTop: 2 },
  menuDivider: { height: 1, backgroundColor: Colors.border, marginLeft: Spacing.md + 34 + Spacing.md },
  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    width: '90%',
    maxWidth: 320,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadows.lg,
  },
  modalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: FontSizes.xl,
    fontWeight: '800',
    color: Colors.text,
  },
  modalMessage: {
    fontSize: FontSizes.md,
    color: Colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    width: '100%',
    marginTop: Spacing.xs,
  },
  modalBtn: { flex: 1 },
});
