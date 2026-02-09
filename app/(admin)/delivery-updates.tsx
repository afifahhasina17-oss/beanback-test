import React from 'react';
import { View, Text, StyleSheet, ScrollView, ImageBackground } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Truck as TruckIcon, MapPin } from 'lucide-react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { theme } from '@/constants/theme';
import { LogisticsEntry } from '@/types';

export default function DeliveryUpdates() {
  const { logistics, pickupRequests } = useApp();
  const { translateStatusToEnglish } = useLanguage();

  const requestTimelines = React.useMemo(() => {
    const timelineGroups: { [key: string]: LogisticsEntry[] } = {};
    
    logistics.forEach((entry: LogisticsEntry) => {
      const requestKey = entry.relatedPickupRequestId || 'general';
      if (!timelineGroups[requestKey]) {
        timelineGroups[requestKey] = [];
      }
      timelineGroups[requestKey].push(entry);
    });

    return Object.entries(timelineGroups).map(([requestId, entries]) => {
      const sortedEntries = entries.sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      const pickupRequest = pickupRequests.find((r: any) => r.id === requestId);
      const hotelName = pickupRequest?.hotelName || sortedEntries[0]?.hotelName || 'Unknown Hotel';
      const mass = pickupRequest?.mass || 0;
      
      return {
        requestId,
        hotelName,
        mass,
        entries: sortedEntries,
      };
    }).sort((a, b) => {
      const aLatest = new Date(a.entries[a.entries.length - 1]?.date || 0).getTime();
      const bLatest = new Date(b.entries[b.entries.length - 1]?.date || 0).getTime();
      return bLatest - aLatest;
    });
  }, [logistics, pickupRequests]);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Delivery Updates',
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
                  <TruckIcon size={28} color={theme.colors.primary} />
                </View>
                <Text style={styles.title}>Delivery Timelines</Text>
                <Text style={styles.subtitle}>Track all pickup requests</Text>
              </View>

              {requestTimelines.length === 0 ? (
                <View style={styles.emptyState}>
                  <TruckIcon size={48} color={theme.colors.textTertiary} />
                  <Text style={styles.emptyText}>No delivery updates yet</Text>
                </View>
              ) : (
                requestTimelines.map((timeline) => {
                  const timelineTitle = `${timeline.hotelName} delivery timeline for ${timeline.mass} kg of coffee`;
                  
                  const routeCoordinates = timeline.entries
                    .filter((e: LogisticsEntry) => e.locationCoords)
                    .map((e: LogisticsEntry) => e.locationCoords!);
                  
                  const hasMapData = routeCoordinates.length > 0;
                  
                  return (
                    <View key={timeline.requestId} style={styles.timelineSection}>
                      <View style={styles.timelineHeader}>
                        <Text style={styles.timelineTitle}>{timelineTitle}</Text>
                      </View>
                      
                      {hasMapData && (
                        <View style={styles.mapContainer}>
                          <MapView
                            style={styles.map}
                            provider={PROVIDER_GOOGLE}
                            initialRegion={{
                              latitude: routeCoordinates[0].latitude,
                              longitude: routeCoordinates[0].longitude,
                              latitudeDelta: 0.5,
                              longitudeDelta: 0.5,
                            }}
                          >
                            {timeline.entries.map((entry: LogisticsEntry, index: number) => {
                              if (!entry.locationCoords) return null;
                              
                              const isFirst = index === 0;
                              const isLast = index === timeline.entries.length - 1;
                              
                              return (
                                <Marker
                                  key={entry.id}
                                  coordinate={entry.locationCoords}
                                  title={entry.description}
                                  description={entry.locationName || ''}
                                  pinColor={isFirst ? 'green' : isLast ? 'blue' : 'red'}
                                />
                              );
                            })}
                            
                            {routeCoordinates.length > 1 && (
                              <Polyline
                                coordinates={routeCoordinates}
                                strokeColor={theme.colors.primary}
                                strokeWidth={3}
                              />
                            )}
                          </MapView>
                        </View>
                      )}
                      
                      <View style={styles.timeline}>
                        {timeline.entries.map((entry: LogisticsEntry, index: number) => (
                          <View key={entry.id} style={styles.timelineItem}>
                            <View style={styles.timelineDot} />
                            {index < timeline.entries.length - 1 && <View style={styles.timelineLine} />}
                            
                            <View style={styles.deliveryCard}>
                              <View style={styles.deliveryHeader}>
                                <Text style={styles.deliveryDescription}>{translateStatusToEnglish(entry.description)}</Text>
                                <Text style={styles.deliveryTime}>
                                  {new Date(entry.date).toLocaleTimeString('en-US', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </Text>
                              </View>
                              <Text style={styles.deliveryDate}>
                                {new Date(entry.date).toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </Text>
                              
                              {entry.locationName && (
                                <View style={styles.locationInfo}>
                                  <MapPin size={14} color={theme.colors.primary} />
                                  <Text style={styles.locationText}>{entry.locationName}</Text>
                                </View>
                              )}
                              
                              <View style={styles.deliveryFooter}>
                                <Text style={styles.deliveryDistance}>{entry.distance} km</Text>
                                <Text style={styles.deliveryEmissions}>
                                  {(entry.distance * 0.26).toFixed(2)} kg CO₂
                                </Text>
                              </View>
                            </View>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })
              )}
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
  timelineSection: {
    marginBottom: theme.spacing.xxl,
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
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.primary,
  },
  timelineTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
    flex: 1,
  },
  timeline: {
    paddingLeft: theme.spacing.md,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    position: 'relative' as const,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.colors.primary,
    marginRight: theme.spacing.md,
    marginTop: theme.spacing.lg,
    zIndex: 1,
    borderWidth: 2,
    borderColor: theme.colors.card,
  },
  timelineLine: {
    position: 'absolute' as const,
    left: 6,
    top: theme.spacing.lg + 14,
    width: 2,
    height: '100%',
    backgroundColor: theme.colors.borderLight,
  },
  deliveryCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  deliveryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.xs,
  },
  deliveryDescription: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  deliveryTime: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.semibold,
  },
  deliveryDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  deliveryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  deliveryDistance: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  deliveryEmissions: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.warning,
    fontWeight: theme.fontWeight.semibold,
  },
  mapContainer: {
    height: 300,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  locationText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    flex: 1,
  },
});
