import React from 'react';
import { View, Text, StyleSheet, ScrollView, ImageBackground } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock, Truck } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { theme } from '@/constants/theme';
import { LogisticsEntry } from '@/types';

export default function LogisticsHistory() {
  const { logistics } = useApp();
  const { displayName } = useAuth();

  const myLogistics = logistics.filter((entry: LogisticsEntry) => entry.loggedBy === displayName);
  const myTotalDistance = myLogistics.reduce((sum: number, entry: LogisticsEntry) => sum + entry.distance, 0);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Delivery History',
          headerStyle: {
            backgroundColor: theme.colors.card,
          },
          headerTitleStyle: {
            fontWeight: '600' as const,
            fontSize: 17,
            color: theme.colors.text,
          },
        }}
      />
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800' }}
        style={styles.background}
        imageStyle={styles.backgroundImage}
      >
        <View style={styles.overlay}>
          <SafeAreaView style={styles.safeArea} edges={[]}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
              <View style={styles.header}>
                <View style={styles.headerIcon}>
                  <Clock size={28} color={theme.colors.primary} />
                </View>
                <Text style={styles.title}>Delivery History</Text>
                <Text style={styles.subtitle}>All logged deliveries</Text>
              </View>

              <View style={styles.statsCard}>
                <Truck size={32} color={theme.colors.primary} />
                <View style={styles.statsContent}>
                  <Text style={styles.statsValue}>{myTotalDistance.toFixed(1)} km</Text>
                  <Text style={styles.statsLabel}>Total Distance Travelled</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Timeline</Text>
                {myLogistics.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Truck size={48} color={theme.colors.textTertiary} />
                    <Text style={styles.emptyText}>No deliveries logged yet</Text>
                  </View>
                ) : (
                  <View style={styles.timeline}>
                    {[...myLogistics].reverse().map((entry: LogisticsEntry, index: number) => (
                      <View key={entry.id} style={styles.timelineItem}>
                        <View style={styles.timelineDot} />
                        {index !== myLogistics.length - 1 && <View style={styles.timelineLine} />}
                        <View style={styles.timelineContent}>
                          <View style={styles.timelineCard}>
                            <View style={styles.timelineHeader}>
                              <Text style={styles.timelineDescription}>{entry.description}</Text>
                              <Text style={styles.timelineTime}>
                                {new Date(entry.date).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </Text>
                            </View>
                            <Text style={styles.timelineDate}>
                              {new Date(entry.date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </Text>
                            <View style={styles.timelineFooter}>
                              <View style={styles.distanceBadge}>
                                <Text style={styles.distanceBadgeText}>{entry.distance} km</Text>
                              </View>
                              <Text style={styles.emissionsText}>
                                {(entry.distance * 0.26).toFixed(2)} kg CO₂
                              </Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  backgroundImage: {
    opacity: 0.15,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(245, 239, 231, 0.9)',
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  headerIcon: {
    width: 64,
    height: 64,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: theme.fontSize.xxxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  statsCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  statsContent: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  statsValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
  },
  statsLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  emptyState: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  emptyText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
  timeline: {
    paddingLeft: theme.spacing.md,
  },
  timelineItem: {
    position: 'relative',
    marginBottom: theme.spacing.lg,
  },
  timelineDot: {
    position: 'absolute',
    left: 0,
    top: 8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    borderWidth: 3,
    borderColor: theme.colors.card,
    zIndex: 2,
  },
  timelineLine: {
    position: 'absolute',
    left: 7,
    top: 24,
    width: 2,
    bottom: -theme.spacing.lg,
    backgroundColor: theme.colors.borderLight,
    zIndex: 1,
  },
  timelineContent: {
    marginLeft: theme.spacing.xl,
  },
  timelineCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.xs,
  },
  timelineDescription: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    flex: 1,
  },
  timelineTime: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.semibold,
  },
  timelineDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  timelineFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  distanceBadge: {
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  distanceBadgeText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.card,
    fontWeight: theme.fontWeight.bold,
  },
  emissionsText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.warning,
    fontWeight: theme.fontWeight.semibold,
  },
});
