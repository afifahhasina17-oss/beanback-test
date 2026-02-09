import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import PickupCalendar from '@/components/PickupCalendar';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Package, CheckCircle, XCircle, Zap } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { theme } from '@/constants/theme';
import { LogisticsPickupRequest } from '@/types';

export default function LogisticsRequests() {
  const { pickupRequests, respondToPickupRequest, isRespondingToPickupRequest } = useApp();
  const { displayName } = useAuth();
  const { t, getHotelNameTranslated } = useLanguage();
  const [calendarVisible, setCalendarVisible] = useState<boolean>(false);
  const [selectedRequest, setSelectedRequest] = useState<LogisticsPickupRequest | null>(null);

  const pendingRequests = pickupRequests.filter(
    (r: LogisticsPickupRequest) => 
      r.status === 'pending' && 
      (!r.assignedToLogistics || r.assignedToLogistics === displayName) &&
      (!r.excludeLogistics || !r.excludeLogistics.includes(displayName || ''))
  );
  const completedRequests = pickupRequests.filter(
    (r: LogisticsPickupRequest) => r.status !== 'pending' && r.assignedToLogistics === displayName
  );

  const handleAccept = (request: LogisticsPickupRequest) => {
    if (request.isUrgent) {
      Alert.alert(
        t.logistics.acceptUrgentPickup,
        `${t.logistics.urgentDelivery} ${getHotelNameTranslated(request.hotelName)} ${request.mass} kg?`,
        [
          { text: t.common.cancel, style: 'cancel' },
          {
            text: t.common.accept,
            onPress: () => {
              const todayDate = new Date().toISOString();
              respondToPickupRequest({
                id: request.id,
                status: 'accepted',
                respondedBy: displayName || 'Logistics',
                selectedPickupDate: todayDate,
              });
              Alert.alert(t.common.success, `${t.logistics.pickupScheduled} today.`);
            },
          },
        ]
      );
    } else if (request.proposedPickupDates && request.proposedPickupDates.length > 0) {
      setSelectedRequest(request);
      setCalendarVisible(true);
    } else {
      Alert.alert(
        t.logistics.acceptPickupRequest,
        `${t.common.accept} ${getHotelNameTranslated(request.hotelName)} ${request.mass} kg?`,
        [
          { text: t.common.cancel, style: 'cancel' },
          {
            text: t.common.accept,
            onPress: () => {
              respondToPickupRequest({
                id: request.id,
                status: 'accepted',
                respondedBy: displayName || 'Logistics',
              });
              Alert.alert(t.common.success, t.logistics.pickupScheduled);
            },
          },
        ]
      );
    }
  };

  const handlePickupDateSelected = (dates: string[]) => {
    if (!selectedRequest || dates.length === 0) return;

    const selectedDate = dates[0];
    const timeSlot = selectedRequest.proposedPickupTimeSlots?.[selectedDate];

    respondToPickupRequest({
      id: selectedRequest.id,
      status: 'accepted',
      respondedBy: displayName || 'Logistics',
      selectedPickupDate: selectedDate,
      selectedPickupTimeSlot: timeSlot,
    });

    const dateStr = new Date(selectedDate).toLocaleDateString('en-US', { 
      weekday: 'long',
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
    const fullInfo = timeSlot ? `${dateStr} at ${timeSlot}` : dateStr;

    setSelectedRequest(null);
    Alert.alert(t.common.success, `${t.logistics.pickupScheduled} ${fullInfo}`);
  };

  const handleReject = (request: LogisticsPickupRequest) => {
    Alert.alert(
      t.logistics.rejectPickupRequest,
      `${getHotelNameTranslated(request.hotelName)}?`,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.reject,
          style: 'destructive',
          onPress: () => {
            respondToPickupRequest({
              id: request.id,
              status: 'rejected',
              respondedBy: displayName || 'Logistics',
            });
            Alert.alert(t.common.success, t.logistics.pickupRejected);
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return theme.colors.success;
      case 'rejected':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'Accepted';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Pending';
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: t.logistics.pickupRequests,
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
      <View style={styles.background}>
        <SafeAreaView style={styles.safeArea} edges={['bottom']}>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              <View style={styles.header}>
                <View style={styles.headerIcon}>
                  <Package size={28} color={theme.colors.primary} strokeWidth={2} />
                </View>
                <Text style={styles.title}>{t.logistics.pickupRequests}</Text>
                <Text style={styles.subtitle}>{t.logistics.acceptAndSchedule}</Text>
              </View>

              {pendingRequests.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{t.logistics.pendingRequests}</Text>
                  {pendingRequests.map((request: LogisticsPickupRequest) => (
                    <View key={request.id} style={[styles.requestCard, request.isUrgent && styles.urgentCard]}>
                      {request.isUrgent && (
                        <View style={styles.urgentBadge}>
                          <Zap size={16} color={theme.colors.card} />
                          <Text style={styles.urgentBadgeText}>{t.logistics.urgentSameDay}</Text>
                        </View>
                      )}
                      <View style={styles.requestHeader}>
                        <Text style={styles.requestTitle}>
                          {getHotelNameTranslated(request.hotelName)}{t.logistics.pickupRequest}
                        </Text>
                        <Text style={styles.requestMass}>
                          {request.mass} kg
                        </Text>
                        <Text style={styles.requestDate}>
                          {new Date(request.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </Text>
                      </View>

                      <View style={styles.requestActions}>
                        <TouchableOpacity
                          style={[styles.actionButton, styles.acceptButton]}
                          onPress={() => handleAccept(request)}
                          disabled={isRespondingToPickupRequest}
                          activeOpacity={0.7}
                        >
                          <CheckCircle size={18} color={theme.colors.card} />
                          <Text style={styles.actionButtonText}>{t.common.accept}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionButton, styles.rejectButton]}
                          onPress={() => handleReject(request)}
                          disabled={isRespondingToPickupRequest}
                          activeOpacity={0.7}
                        >
                          <XCircle size={18} color={theme.colors.card} />
                          <Text style={styles.actionButtonText}>{t.common.reject}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {completedRequests.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{t.logistics.requestHistory}</Text>
                  {completedRequests.map((request: LogisticsPickupRequest) => (
                    <View key={request.id} style={styles.historyCard}>
                      <View style={styles.historyHeader}>
                        <Text style={styles.historyTitle}>
                          {getHotelNameTranslated(request.hotelName)} - {request.mass} kg
                        </Text>
                        <View
                          style={[
                            styles.statusBadge,
                            { backgroundColor: getStatusColor(request.status) },
                          ]}
                        >
                          <Text style={styles.statusBadgeText}>
                            {getStatusLabel(request.status)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.historyDate}>
                        {t.logistics.requested}: {new Date(request.date).toLocaleDateString()}
                      </Text>
                      {request.logisticsResponse && (
                        <View style={styles.responseInfo}>
                          <Text style={styles.responseText}>
                            {t.logistics.respondedBy}: {request.logisticsResponse.respondedBy}
                          </Text>
                          <Text style={styles.responseText}>
                            {t.logistics.date}: {new Date(request.logisticsResponse.respondedAt).toLocaleDateString()}
                          </Text>
                          {request.confirmedPickupDate && (
                            <Text style={styles.responseText}>
                              {t.logistics.pickup}: {new Date(request.confirmedPickupDate).toLocaleDateString('en-US', { 
                                weekday: 'short',
                                month: 'short', 
                                day: 'numeric' 
                              })}{request.confirmedPickupTimeSlot ? ` ${request.confirmedPickupTimeSlot}` : ''}
                            </Text>
                          )}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {pickupRequests.length === 0 && (
                <View style={styles.emptyState}>
                  <Package size={48} color={theme.colors.textTertiary} />
                  <Text style={styles.emptyText}>{t.logistics.noPickupRequests}</Text>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        </View>

      <PickupCalendar
        visible={calendarVisible}
        onClose={() => {
          setCalendarVisible(false);
          setSelectedRequest(null);
        }}
        onConfirm={handlePickupDateSelected}
        mode="choose"
        availableDates={selectedRequest?.proposedPickupDates || []}
        availableTimeSlots={selectedRequest?.proposedPickupTimeSlots || {}}
        maxSelections={1}
      />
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
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  headerIcon: {
    width: 56,
    height: 56,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.round,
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
    textAlign: 'center',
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
  requestCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  requestHeader: {
    marginBottom: theme.spacing.md,
  },
  requestTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  requestMass: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  requestDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  requestActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    gap: theme.spacing.xs,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 3,
    elevation: 2,
  },
  acceptButton: {
    backgroundColor: theme.colors.success,
  },
  rejectButton: {
    backgroundColor: theme.colors.error,
  },
  actionButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
  },
  historyCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 1,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  historyTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  statusBadgeText: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
  },
  historyDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  responseInfo: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  responseText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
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
  emptyText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
  urgentCard: {
    backgroundColor: theme.colors.errorLight,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.error,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    alignSelf: 'flex-start',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  urgentBadgeText: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
  },
});
