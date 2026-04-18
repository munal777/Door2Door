import React, { useCallback, useState } from "react";
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Bell, PackageOpen } from "lucide-react-native";
import { Colors, Spacing, FontSizes, BorderRadius } from "@/constants/theme";
import {
  AppNotification,
  notificationApiService,
} from "@/services/notification.service";
import { useToast } from "@/hooks/useToast";
import { Toast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";

export default function NotificationsScreen() {
  const router = useRouter();
  const [toastRef, toast] = useToast();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchNotifications = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const resp = await notificationApiService.list();
      if (resp.IsSuccess && resp.Result) {
        setNotifications(resp.Result);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchNotifications();
    }, [fetchNotifications]),
  );

  const handleMarkAllRead = async () => {
    const unreadCount = notifications.filter((n) => !n.is_read).length;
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
        prev.map((n) =>
          n.id === notification.id ? { ...n, is_read: true } : n,
        ),
      );
      await notificationApiService.markAsRead(notification.id);
    }

    if (notification.data?.screen === "track") {
      router.push("/(tabs)/track");
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconWrap}>
        <Bell size={24} color={Colors.primary} strokeWidth={2} />
      </View>
      <Text style={styles.emptyTitle}>All caught up</Text>
      <Text style={styles.emptySubtitle}>No new notifications right now.</Text>
    </View>
  );

  const renderNotification = ({ item }: { item: AppNotification }) => {
    const isUnread = !item.is_read;

    return (
      <TouchableOpacity
        style={[styles.itemCard, isUnread && styles.itemCardUnread]}
        onPress={() => void handleTapNotification(item)}
        activeOpacity={0.85}
      >
        <View
          style={[styles.itemIconWrap, isUnread && styles.itemIconWrapUnread]}
        >
          {item.data?.event === "order_accepted" ? (
            <PackageOpen
              size={18}
              color={isUnread ? Colors.primary : Colors.mutedForeground}
              strokeWidth={2}
            />
          ) : (
            <Bell
              size={18}
              color={isUnread ? Colors.primary : Colors.mutedForeground}
              strokeWidth={2}
            />
          )}
        </View>

        <View style={styles.itemContent}>
          <View style={styles.itemTitleRow}>
            <Text
              style={[styles.itemTitle, isUnread && styles.itemTitleUnread]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {isUnread ? <View style={styles.unreadDot} /> : null}
          </View>
          <Text style={styles.itemBody} numberOfLines={2}>
            {item.body}
          </Text>
          <Text style={styles.itemTime}>{formatDate(item.created_at)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Toast ref={toastRef} />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderNotification}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={[
            styles.listContent,
            notifications.length === 0 && styles.listContentEmpty,
          ]}
          ListHeaderComponent={
            unreadCount > 0 ? (
              <View style={styles.listHeader}>
                <Button
                  title="Mark all read"
                  variant="ghost"
                  size="sm"
                  onPress={handleMarkAllRead}
                />
              </View>
            ) : null
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void fetchNotifications(true)}
              tintColor={Colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listHeader: {
    alignItems: "flex-end",
    marginBottom: Spacing.xs,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xs,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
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
    marginBottom: 2,
  },
  emptySubtitle: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    textAlign: "center",
    lineHeight: 19,
  },
  itemCard: {
    flexDirection: "row",
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  itemCardUnread: {
    borderColor: Colors.primary + "2E",
    backgroundColor: Colors.primaryLight,
  },
  itemIconWrap: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  itemIconWrapUnread: {
    backgroundColor: Colors.primaryLight,
  },
  itemContent: {
    flex: 1,
  },
  itemTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
    gap: Spacing.sm,
  },
  itemTitle: {
    flex: 1,
    fontSize: FontSizes.sm,
    fontWeight: "600",
    color: Colors.text,
  },
  itemTitleUnread: {
    fontWeight: "700",
  },
  itemBody: {
    fontSize: FontSizes.sm,
    color: Colors.mutedForeground,
    lineHeight: 19,
    marginBottom: 4,
  },
  itemTime: {
    fontSize: FontSizes.xs,
    color: Colors.mutedForeground,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
});
