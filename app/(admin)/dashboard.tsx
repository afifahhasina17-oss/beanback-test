import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Leaf, Package, TruckIcon, Coffee, Download } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { theme } from '@/constants/theme';
import { BarChart } from '@/components/BarChart';
import { StorageJar } from '@/components/StorageJar';
import { LogisticsEntry, LogisticsPickupRequest } from '@/types';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function AdminDashboard() {
  const {
    currentMonthEmissions,
    totalEmissionsSaved,
    monthlyEmissionsData,
    annualEmissions,
    storage,
    logistics,
    pickupRequests,
  } = useApp();
  const [isDownloading, setIsDownloading] = useState(false);

  const downloadProofOfDeliveries = async () => {
    try {
      setIsDownloading(true);
      
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      
      const deliveriesWithProof = (pickupRequests as LogisticsPickupRequest[]).filter((request) => {
        if (!request.proofOfDelivery || request.status !== 'accepted') return false;
        const requestDate = new Date(request.date);
        return requestDate.getMonth() === currentMonth && requestDate.getFullYear() === currentYear;
      });

      if (deliveriesWithProof.length === 0) {
        Alert.alert('No Deliveries', 'No proof of deliveries found for this month.');
        setIsDownloading(false);
        return;
      }

      if (Platform.OS === 'web') {
        const htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <title>Proof of Deliveries - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 40px; background: #f5f5f5; }
                .header { text-align: center; margin-bottom: 40px; }
                .header h1 { color: #2D5F3F; margin: 0; }
                .header p { color: #666; margin-top: 8px; }
                .delivery-card { background: white; border-radius: 12px; padding: 24px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); page-break-inside: avoid; }
                .delivery-header { border-bottom: 2px solid #2D5F3F; padding-bottom: 16px; margin-bottom: 16px; }
                .hotel-name { font-size: 20px; font-weight: bold; color: #2D5F3F; margin: 0 0 8px 0; }
                .delivery-info { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
                .info-item { }
                .info-label { font-size: 12px; color: #666; margin-bottom: 4px; }
                .info-value { font-size: 14px; font-weight: 600; color: #333; }
                .proof-image { width: 100%; max-width: 600px; border-radius: 8px; margin-top: 16px; }
                @media print {
                  body { padding: 20px; }
                  .delivery-card { page-break-inside: avoid; }
                }
              </style>
            </head>
            <body>
              <div class="header">
                <h1>Proof of Deliveries</h1>
                <p>${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
                <p>Total Deliveries: ${deliveriesWithProof.length}</p>
              </div>
              ${deliveriesWithProof.map((delivery, index) => `
                <div class="delivery-card">
                  <div class="delivery-header">
                    <h2 class="hotel-name">Delivery #${index + 1} - ${delivery.hotelName}</h2>
                  </div>
                  <div class="delivery-info">
                    <div class="info-item">
                      <div class="info-label">Hotel Name</div>
                      <div class="info-value">${delivery.hotelName}</div>
                    </div>
                    <div class="info-item">
                      <div class="info-label">Mass Collected</div>
                      <div class="info-value">${delivery.mass} kg</div>
                    </div>
                    <div class="info-item">
                      <div class="info-label">Pickup Date</div>
                      <div class="info-value">${delivery.confirmedPickupDate ? new Date(delivery.confirmedPickupDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</div>
                    </div>
                    <div class="info-item">
                      <div class="info-label">Logistics Partner</div>
                      <div class="info-value">${delivery.assignedToLogistics || 'N/A'}</div>
                    </div>
                  </div>
                  <div class="info-label">Proof of Delivery:</div>
                  <img src="${delivery.proofOfDelivery}" alt="Proof of Delivery" class="proof-image" />
                </div>
              `).join('')}
            </body>
          </html>
        `;

        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `proof-of-deliveries-${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).replace(' ', '-')}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        Alert.alert('Success', `Downloaded ${deliveriesWithProof.length} proof of deliveries. Open the HTML file in a browser and print to PDF if needed.`);
      } else {
        const fileName = `proof-of-deliveries-${Date.now()}.html`;
        const file = new File(Paths.cache, fileName);
        
        const htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Proof of Deliveries - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</title>
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; padding: 20px; background: #f5f5f5; margin: 0; }
                .header { text-align: center; margin-bottom: 30px; background: white; padding: 24px; border-radius: 12px; }
                .header h1 { color: #2D5F3F; margin: 0; font-size: 24px; }
                .header p { color: #666; margin-top: 8px; font-size: 14px; }
                .delivery-card { background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
                .delivery-header { border-bottom: 2px solid #2D5F3F; padding-bottom: 12px; margin-bottom: 16px; }
                .hotel-name { font-size: 18px; font-weight: bold; color: #2D5F3F; margin: 0; }
                .delivery-info { margin-bottom: 16px; }
                .info-item { margin-bottom: 12px; }
                .info-label { font-size: 12px; color: #666; margin-bottom: 4px; }
                .info-value { font-size: 14px; font-weight: 600; color: #333; }
                .proof-image { width: 100%; border-radius: 8px; margin-top: 12px; }
              </style>
            </head>
            <body>
              <div class="header">
                <h1>Proof of Deliveries</h1>
                <p>${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
                <p>Total Deliveries: ${deliveriesWithProof.length}</p>
              </div>
              ${deliveriesWithProof.map((delivery, index) => `
                <div class="delivery-card">
                  <div class="delivery-header">
                    <h2 class="hotel-name">Delivery #${index + 1} - ${delivery.hotelName}</h2>
                  </div>
                  <div class="delivery-info">
                    <div class="info-item">
                      <div class="info-label">Hotel Name</div>
                      <div class="info-value">${delivery.hotelName}</div>
                    </div>
                    <div class="info-item">
                      <div class="info-label">Mass Collected</div>
                      <div class="info-value">${delivery.mass} kg</div>
                    </div>
                    <div class="info-item">
                      <div class="info-label">Pickup Date</div>
                      <div class="info-value">${delivery.confirmedPickupDate ? new Date(delivery.confirmedPickupDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</div>
                    </div>
                    <div class="info-item">
                      <div class="info-label">Logistics Partner</div>
                      <div class="info-value">${delivery.assignedToLogistics || 'N/A'}</div>
                    </div>
                  </div>
                  <div class="info-label">Proof of Delivery:</div>
                  <img src="${delivery.proofOfDelivery}" alt="Proof of Delivery" class="proof-image" />
                </div>
              `).join('')}
            </body>
          </html>
        `;
        
        file.write(htmlContent);
        
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(file.uri, {
            mimeType: 'text/html',
            dialogTitle: 'Proof of Deliveries',
            UTI: 'public.html',
          });
        } else {
          Alert.alert('Error', 'Sharing is not available on this device');
        }
      }
    } catch (error) {
      console.error('Error downloading proof of deliveries:', error);
      Alert.alert('Error', 'Failed to download proof of deliveries');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Dashboard',
          headerStyle: {
            backgroundColor: theme.colors.card,
          },
          headerTitleStyle: {
            fontWeight: '600' as const,
            fontSize: 18,
            color: theme.colors.text,
          },
          headerTintColor: theme.colors.text,
          headerRight: () => (
            <TouchableOpacity
              onPress={downloadProofOfDeliveries}
              disabled={isDownloading}
              style={styles.headerButton}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <Download size={20} color={theme.colors.primary} strokeWidth={2} />
              )}
            </TouchableOpacity>
          ),
        }}
      />
      <View style={styles.background}>
        <SafeAreaView style={styles.safeArea} edges={['bottom']}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={styles.headerIcon}>
                <Coffee size={32} color={theme.colors.primary} strokeWidth={2} />
              </View>
              <Text style={styles.title}>Gernise Global</Text>
              <Text style={styles.subtitle}>Coffee Ground Sustainability</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <View style={styles.statIconCircle}>
                  <Leaf size={20} color={theme.colors.success} strokeWidth={2.5} />
                </View>
                <Text style={styles.statValue}>{totalEmissionsSaved.toFixed(0)}</Text>
                <Text style={styles.statUnit}>kg CO₂ saved</Text>
              </View>
              
              <View style={styles.statCard}>
                <View style={[styles.statIconCircle, { backgroundColor: theme.colors.warningLight }]}>
                  <Package size={20} color={theme.colors.warning} strokeWidth={2.5} />
                </View>
                <Text style={styles.statValue}>{storage.currentStock}</Text>
                <Text style={styles.statUnit}>kg collected</Text>
              </View>
            </View>

            <View style={styles.miniStatsRow}>
              <View style={styles.miniStatCard}>
                <Text style={styles.miniStatValue}>{currentMonthEmissions.toFixed(1)}</Text>
                <Text style={styles.miniStatLabel}>kg CO₂ this month</Text>
              </View>
              
              <View style={styles.miniStatCard}>
                <Text style={styles.miniStatValue}>{annualEmissions.toFixed(1)}</Text>
                <Text style={styles.miniStatLabel}>kg CO₂ annual</Text>
              </View>
            </View>

            <View style={styles.chartsContainer}>
              <View style={styles.chartCard}>
                <View style={styles.storageWrapper}>
                  <StorageJar currentStock={storage.currentStock} totalCapacity={storage.totalCapacity} />
                </View>
              </View>

              <View style={styles.chartCard}>
                <BarChart data={monthlyEmissionsData} allLogistics={logistics} />
              </View>
            </View>

            <TouchableOpacity
              style={styles.downloadButton}
              onPress={downloadProofOfDeliveries}
              disabled={isDownloading}
              activeOpacity={0.7}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Download size={20} color="white" strokeWidth={2} />
              )}
              <Text style={styles.downloadButtonText}>
                {isDownloading ? 'Downloading...' : 'Download Proof of Deliveries'}
              </Text>
            </TouchableOpacity>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Activity</Text>
              {logistics.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <TruckIcon size={32} color={theme.colors.primary} />
                  </View>
                  <Text style={styles.emptyText}>No deliveries yet</Text>
                  <Text style={styles.emptySubtext}>Activity will appear here</Text>
                </View>
              ) : (
                (() => {
                  const requestGroups: { [key: string]: LogisticsEntry[] } = {};
                  logistics.forEach((entry: LogisticsEntry) => {
                    const requestKey = entry.relatedPickupRequestId || 'general';
                    if (!requestGroups[requestKey]) {
                      requestGroups[requestKey] = [];
                    }
                    requestGroups[requestKey].push(entry);
                  });

                  const mostRecentUpdates = Object.entries(requestGroups)
                    .map(([requestId, entries]) => {
                      const sortedEntries = entries.sort((a, b) => 
                        new Date(b.date).getTime() - new Date(a.date).getTime()
                      );
                      return sortedEntries[0];
                    })
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 3);

                  return mostRecentUpdates.map((entry: LogisticsEntry) => {
                    const hotelName = entry.hotelName || 'Unknown Hotel';
                    const status = entry.description || 'Status update';
                    
                    return (
                      <View key={entry.id} style={styles.activityCard}>
                        <View style={styles.activityIconCircle}>
                          <TruckIcon size={16} color={theme.colors.primary} strokeWidth={2} />
                        </View>
                        <View style={styles.activityContent}>
                          <Text style={styles.activityTitle}>{hotelName}</Text>
                          <Text style={styles.activityStatus}>{status}</Text>
                          <Text style={styles.activityTime}>
                            {new Date(entry.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })} · {new Date(entry.date).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </Text>
                        </View>
                      </View>
                    );
                  });
                })()
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  safeArea: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconCircle: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  statValue: {
    fontSize: 32,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: 4,
  },
  statUnit: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  miniStatCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 1,
  },
  miniStatValue: {
    fontSize: 20,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: 4,
  },
  miniStatLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  chartsContainer: {
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  chartCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  storageWrapper: {
    alignItems: 'center',
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  emptyState: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xxl,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  activityCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 1,
  },
  activityIconCircle: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.round,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: 2,
  },
  activityStatus: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  activityTime: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textTertiary,
  },
  headerButton: {
    marginRight: 12,
    padding: 8,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
    gap: 8,
  },
  downloadButtonText: {
    color: 'white',
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
  },
});
