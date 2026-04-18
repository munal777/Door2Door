import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Bell, Check, PackageOpen } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius, Shadows } from "@/constants/theme";
import { AppNotification, notificationApiService } from "@/services/notification.service";
import { useToast } from "@/hooks/useToast";
import { Toast } from "@/components/ui/Toast";

export default function NotificationsScreen() {
  const router = useRouter();
  const [toastRef, toast] = useToast();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchNotifications = async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else if (notifications.length === 0) setIsLoading(true);

    try {
      const resp = await notificationApiService.list();
      if (resp.IsSuccess && resp.Result) {
        setNotifications(resp.Result);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      void fetchNotifications();
    }, [])
  );

  const handleMarkAllRead = async () => {
    const unreadCount = notifications.filter(n => !n.is_read).length;
    if (unreadCount === 0) return;

    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    const resp = await notificationApiService.markAsRead("all");
    if (resp.IsSuccess) {
      toast.success("All notifications marked as read");
    } else {
      toast.error("Failed to mark notifications as read");
    }
  };

  const handleTapNotification = async (notification: AppNotification) => {
    if (!notification.is_read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      await notificationApiService.markAsRead(notification.id);
    }

    if (notification.data?.screen === "track") {
      router.push("/(tabs)/track"); 
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <View style={styles.container}>
      <Toast ref={toastRef} />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead} style={styles.markReadBtn} activeOpacity={0.8}>
            <Check size={16} color={Colors.primary} strokeWidth={2.5} />
            <Text style={styles.markReadText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void fetchNotifications(true)}
            tintColor={Colors.primary}
          />
        }
      >
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.iconWrap}>
              <Bell size={28} color={Colors.primary} strokeWidth={2} />
            </View>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptySubtitle}>
              You have no new notifications right now.
            </Text>
          </View>
        ) : (
          notifications.map((notif) => (
            <TouchableOpacity
              key={notif.id}
              style={[
                styles.card,
                !notif.is_read && styles.cardUnread
              ]}
              onPress={() => void handleTapNotification(notif)}
              activeOpacity={0.8}
            >
              <View style={[styles.cardIconWrap, !notif.is_read && styles.cardIconWrapUnread]}>
                {notif.data?.event === 'order_accepted' ? (
                  <PackageOpen size={20} color={!notif.is_read ? Colors.primary : Colors.mutedForeground} strokeWidth={2} />
                ) : (
                  <Bell size={20} color={!notif.is_read ? Colors.primary : Colors.mutedForeground} strokeWidth={2} />
                )}
              </View>
              <View style={styles.cardContent}>
                <Text style={[styles.cardTitle, !notif.is_read && styles.cardTitleUnread]}>
                  {notif.title}
                </Text>
                <Text style={styles.cardBody} numberOfLines={2}>{notif.body}</Text>
                <Text style={styles.cardTime}>
                  {new Date(notif.created_at).toLocaleDateString(undefined, {
                    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
                  })}
                </Text>
              </View>
              {!notif.is_read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl + Spacing.sm,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.card,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSizes.xl,
    fontWeight: '800',
    color: Colors.text,
  },
  badge: {
    backgroundColor: Colors.destructive,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    color: '#fff',
    fontSize: FontSizes.xs,
    fontWeight: '700',
  },
  markReadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
  },
  markReadText: {
    color: Colors.primary,
    fontSize: FontSizes.xs,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  center: {
    paddingTop: Spacing.xxl * 2,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    alignItems: "center",
    marginTop: Spacing.xl,
  },
  iconWrap: {
    width: 64,
    height: 64,
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSizes.lg,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  emptySubtitle: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: Spacing.md,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  cardUnread: {
    borderColor: Colors.primary + '40',
    backgroundColor: Colors.primary + '08', // very light tint
  },
  cardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconWrapUnread: {
    backgroundColor: Colors.primaryLight,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: FontSizes.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  cardTitleUnread: {
    fontWeight: '800',
  },
  cardBody: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },
  cardTime: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    marginTop: Spacing.xs,
  },
});
