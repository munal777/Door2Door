import { Text, View, ScrollView, StyleSheet } from "react-native";
import { Package, MapPin, CheckCircle, Clock } from "lucide-react-native";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Colors, Spacing, BorderRadius, FontSizes } from "@/constants/theme";

export default function Index() {
  const { user, logout } = useAuth();

  // Demo stats data
  const stats = [
    {
      label: "Active Orders",
      value: "3",
      icon: Package,
      color: Colors.primary,
    },
    {
      label: "Completed Today",
      value: "12",
      icon: CheckCircle,
      color: Colors.success,
    },
    {
      label: "Total Distance",
      value: "42 km",
      icon: MapPin,
      color: Colors.warning,
    },
    { label: "Hours Online", value: "6.5", icon: Clock, color: Colors.info },
  ];

  // Demo orders data
  const activeOrders = [
    {
      id: "ORD-001",
      pickup: "123 Main St",
      dropoff: "456 Oak Ave",
      status: "Picked Up",
    },
    {
      id: "ORD-002",
      pickup: "789 Pine Rd",
      dropoff: "321 Elm St",
      status: "En Route",
    },
    {
      id: "ORD-003",
      pickup: "555 Maple Dr",
      dropoff: "888 Cedar Ln",
      status: "Pending",
    },
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, Rider! 👋</Text>
          {user && (
            <Text style={styles.subGreeting}>
              {user.first_name} {user.last_name}
            </Text>
          )}
        </View>
        <Button
          variant="outline"
          size="sm"
          onPress={logout}
          style={{ backgroundColor: "white" }}
        >
          Logout
        </Button>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        {stats.map((stat, index) => (
          <View
            key={index}
            style={[styles.statCard, { borderLeftColor: stat.color }]}
          >
            <stat.icon size={24} color={stat.color} />
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* Active Orders Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Active Orders</Text>
        {activeOrders.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <View style={styles.orderHeader}>
              <Text style={styles.orderId}>{order.id}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{order.status}</Text>
              </View>
            </View>
            <View style={styles.orderDetails}>
              <View style={styles.locationRow}>
                <Package size={16} color={Colors.primary} />
                <Text style={styles.locationText}>Pickup: {order.pickup}</Text>
              </View>
              <View style={styles.locationRow}>
                <MapPin size={16} color={Colors.success} />
                <Text style={styles.locationText}>
                  Dropoff: {order.dropoff}
                </Text>
              </View>
            </View>
            <View style={styles.orderActions}>
              <Button
                variant="outline"
                size="sm"
                style={{ flex: 1, marginRight: Spacing.xs }}
              >
                View Details
              </Button>
              <Button variant="primary" size="sm" style={{ flex: 1 }}>
                Update Status
              </Button>
            </View>
          </View>
        ))}
      </View>

      {/* Demo Info */}
      <View style={styles.demoInfo}>
        <Text style={styles.demoText}>
          🚀 This is a demo rider screen. The app uses the same theme and
          components as the consumer app.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: BorderRadius.lg,
    borderBottomRightRadius: BorderRadius.lg,
  },
  greeting: {
    fontSize: FontSizes.xl,
    fontWeight: "bold",
    color: "white",
  },
  subGreeting: {
    fontSize: FontSizes.md,
    color: "rgba(255, 255, 255, 0.9)",
    marginTop: Spacing.xs,
  },
  statsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: Spacing.md,
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "white",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: FontSizes.xxl,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  statLabel: {
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xxs,
  },
  section: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSizes.xl,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  orderCard: {
    backgroundColor: "white",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  orderId: {
    fontSize: FontSizes.lg,
    fontWeight: "bold",
    color: Colors.textPrimary,
  },
  statusBadge: {
    backgroundColor: Colors.primary + "20",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: BorderRadius.sm,
  },
  statusText: {
    fontSize: FontSizes.sm,
    color: Colors.primary,
    fontWeight: "600",
  },
  orderDetails: {
    marginVertical: Spacing.sm,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  locationText: {
    fontSize: FontSizes.md,
    color: Colors.textSecondary,
    marginLeft: Spacing.sm,
  },
  orderActions: {
    flexDirection: "row",
    marginTop: Spacing.sm,
  },
  demoInfo: {
    margin: Spacing.lg,
    padding: Spacing.md,
    backgroundColor: Colors.info + "20",
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.info,
  },
  demoText: {
    fontSize: FontSizes.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
