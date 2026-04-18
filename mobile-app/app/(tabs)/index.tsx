import React from 'react';
import {
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { router, useFocusEffect } from 'expo-router';
import { Bell, Calculator, Package2, User } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { ActionCard } from '@/components/ui/ActionCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TrackingInput } from '@/components/ui/TrackingInput';
import { ShipmentCard } from '@/components/ui/ShipmentCard';
import { Colors, FontSizes, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { orderRequestService } from '@/services/order-request.service';
import { OrderRequestListItem } from '@/types/order-request';

export default function HomeScreen() {
  const { user } = useAuth();
  const tabBarHeight = useBottomTabBarHeight();
  const [recentShipments, setRecentShipments] = React.useState<OrderRequestListItem[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      orderRequestService.getOrderRequestList().then((res) => {
        if (res.IsSuccess && res.Result) {
          setRecentShipments(res.Result.slice(0, 3));
        }
      });
    }, [])
  );

  const handleTrackingSubmit = (trackingCode: string) => {
    const normalized = trackingCode.trim().toUpperCase();
    if (!normalized) return;
    router.push({ pathname: '/(tabs)/track', params: { orderNumber: normalized } });
  };

  const displayName = user?.first_name ? `Hi, ${user.first_name} 👋` : 'Welcome back 👋';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top header */}
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.greeting}>{displayName}</Text>
          <Image source={require('@/assets/logo.png')} style={styles.brandLogo} />
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => router.push('/(tabs)/notifications')}
            activeOpacity={0.8}
          >
            <Bell size={20} color={Colors.text} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, styles.profileBtn]}
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.8}
          >
            <User size={20} color={Colors.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: tabBarHeight + Spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero tracking section */}
        <ImageBackground
          source={require('@/assets/bg.jpg')}
          style={styles.heroSection}
          imageStyle={styles.heroImage}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay} />
          <View style={styles.trackingCard}>
            <Text style={styles.trackingLabel}>Track your shipment</Text>
            <TrackingInput
              onSubmit={handleTrackingSubmit}
              onScan={() => router.push('/(tabs)/track')}
            />
          </View>
        </ImageBackground>

        {/* Main content */}
        <View style={styles.content}>
          {/* Quick Actions */}
          <View style={styles.section}>
            <SectionHeader title="Quick Actions" />
            <ActionCard
              icon={Calculator}
              title="Estimate Delivery Price"
              subtitle="Get an instant price quote"
              onPress={() => router.push('/pricing/estimate')}
            />
            <ActionCard
              icon={Package2}
              title="Create Shipment"
              subtitle="Send a parcel anywhere"
              onPress={() => router.push('/order-request/create')}
            />
          </View>

          {/* Recent Shipments */}
          <View style={[styles.section, { paddingBottom: Spacing.xl }]}>
            <SectionHeader
              title="Recent Requests"
              actionLabel="View All"
              onAction={() => router.push('/(tabs)/shipments')}
            />
            {recentShipments.length > 0 ? (
              <View style={{ gap: Spacing.sm }}>
                {recentShipments.map((shipment) => (
                  <ShipmentCard
                    key={shipment.id}
                    trackingNumber={shipment.request_number}
                    status={shipment.status_display.toLowerCase()}
                    location={`${shipment.pickup_city} to ${shipment.delivery_city}`}
                    onPress={() => router.push('/(tabs)/shipments')}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                Icon={Package2}
                title="No recent requests"
                subtitle="Your active and recent requests will appear here."
                actionLabel="Create Request"
                onAction={() => router.push('/order-request/create')}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
  },
  greeting: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    fontWeight: '500',
  },
  brandLogo: {
    height: 28,
    width: 140,
    resizeMode: 'contain',
    marginLeft: -4,
  },
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBtn: {
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.full,
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    height: 260,
    justifyContent: 'flex-end',
  },
  heroImage: {
    resizeMode: 'cover',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  trackingCard: {
    margin: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  trackingLabel: {
    fontSize: FontSizes.md,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.lg,
  },
});
