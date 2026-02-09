import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import PickupCalendar from '@/components/PickupCalendar';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Package, CheckCircle, XCircle, AlertCircle, Bell, Zap } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { theme } from '@/constants/theme';
import { CoffeeGroundsRequest } from '@/types';

export default function HotelRequests() {
  const { coffeeRequests, respondToRequest, isRespondingToRequest, storage, notificationsEnabled } = useApp();
  const { hotelName } = useAuth();
  const { t, getHotelNameTranslated } = useLanguage();
  const [partialModalVisible, setPartialModalVisible] = useState<boolean>(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');
  const [partialMass, setPartialMass] = useState<string>('');
  const [additionalModalVisible, setAdditionalModalVisible] = useState<boolean>(false);
  const [currentAcceptedRequest, setCurrentAcceptedRequest] = useState<CoffeeGroundsRequest | null>(null);
  const [calendarVisible, setCalendarVisible] = useState<boolean>(false);
  const [acceptedMassForCalendar, setAcceptedMassForCalendar] = useState<number>(0);

  const pendingRequests = coffeeRequests.filter(
    (r: CoffeeGroundsRequest) => 
      r.status === 'pending' && 
      (!r.assignedToHotel || r.assignedToHotel === hotelName) &&
      (!r.excludeHotels || !r.excludeHotels.includes(hotelName || ''))
  );
  const completedRequests = coffeeRequests.filter(
    (r: CoffeeGroundsRequest) => r.status !== 'pending' && r.assignedToHotel === hotelName
  );

  const handleAccept = (request: CoffeeGroundsRequest) => {
    if (request.isUrgent) {
      Alert.alert(
        t.hotel.acceptUrgentRequest,
        `${t.common.accept} ${request.mass} kg? ${t.hotel.pickupWillBe}`,
        [
          { text: t.common.cancel, style: 'cancel' },
          {
            text: t.common.accept,
            onPress: () => {
              setCurrentAcceptedRequest(request);
              setAcceptedMassForCalendar(request.mass);
              setAdditionalModalVisible(true);
            },
          },
        ]
      );
    } else {
      Alert.alert(
        t.hotel.acceptRequest,
        `${t.common.accept} ${request.mass} kg?`,
        [
          { text: t.common.cancel, style: 'cancel' },
          {
            text: t.common.accept,
            onPress: () => {
              setCurrentAcceptedRequest(request);
              setAcceptedMassForCalendar(request.mass);
              setAdditionalModalVisible(true);
            },
          },
        ]
      );
    }
  };

  const handlePartialAccept = (requestId: string) => {
    setSelectedRequestId(requestId);
    setPartialModalVisible(true);
  };

  const handlePartialSubmit = () => {
    const mass = parseFloat(partialMass);
    const request = coffeeRequests.find((r: CoffeeGroundsRequest) => r.id === selectedRequestId);

    if (!request) return;

    if (isNaN(mass) || mass <= 0 || mass > request.mass) {
      Alert.alert(t.hotel.invalidAmount, t.hotel.invalidAmountRange.replace('{max}', request.mass.toString()));
      return;
    }

    setPartialModalVisible(false);
    setPartialMass('');
    setSelectedRequestId('');
    setCurrentAcceptedRequest(request);
    setAcceptedMassForCalendar(mass);
    setCalendarVisible(true);
  };

  const handleReject = (request: CoffeeGroundsRequest) => {
    Alert.alert(
      t.hotel.rejectRequest,
      `${request.mass} kg?`,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.reject,
          style: 'destructive',
          onPress: () => {
            respondToRequest({
              id: request.id,
              status: 'rejected',
              acceptedMass: 0,
              respondedBy: hotelName || 'Hotel',
            });
            Alert.alert(t.common.success, t.hotel.requestRejected);
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return theme.colors.success;
      case 'partially-accepted':
        return theme.colors.warning;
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
      case 'partially-accepted':
        return 'Partially Accepted';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Pending';
    }
  };

  const handleNoAdditional = () => {
    if (!currentAcceptedRequest) return;
    
    setAdditionalModalVisible(false);
    
    if (currentAcceptedRequest.isUrgent) {
      const todayDate = new Date().toISOString();
      handlePickupDatesSelected([todayDate]);
    } else {
      setCalendarVisible(true);
    }
  };

  const handlePickupDatesSelected = (dates: string[], timeSlots?: { [date: string]: string }) => {
    if (!currentAcceptedRequest) return;

    const isPartialAccept = acceptedMassForCalendar < currentAcceptedRequest.mass;
    
    respondToRequest({
      id: currentAcceptedRequest.id,
      status: isPartialAccept ? 'partially-accepted' : 'accepted',
      acceptedMass: acceptedMassForCalendar,
      respondedBy: hotelName || 'Hotel',
      proposedPickupDates: dates,
      proposedPickupTimeSlots: timeSlots,
    });
    
    setCurrentAcceptedRequest(null);
    setAcceptedMassForCalendar(0);
    
    const dateTimeInfo = dates.map(d => {
      const dateStr = new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const timeSlot = timeSlots?.[d];
      return timeSlot ? `${dateStr} (${timeSlot})` : dateStr;
    }).join(', ');
    
    Alert.alert(t.common.success, `${t.hotel.requestAccepted} ${dateTimeInfo}`);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: t.hotel.requests,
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
                <Text style={styles.title}>{t.hotel.requests}</Text>
                <Text style={styles.subtitle}>{t.hotel.respondToRequests}</Text>
              </View>

              {pendingRequests.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>{t.hotel.pendingRequests}</Text>
                  {pendingRequests.map((request: CoffeeGroundsRequest) => (
                    <View key={request.id} style={[styles.requestCard, request.isUrgent && styles.urgentCard]}>
                      {request.isUrgent && (
                        <View style={styles.urgentBadge}>
                          <Zap size={16} color={theme.colors.card} />
                          <Text style={styles.urgentBadgeText}>{t.hotel.urgentSameDay}</Text>
                        </View>
                      )}
                      <View style={styles.requestHeader}>
                        <Text style={styles.requestTitle}>
                          {t.hotel.coffeeGroundRequest} {request.mass} kg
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
                          disabled={isRespondingToRequest}
                          activeOpacity={0.7}
                        >
                          <CheckCircle size={18} color={theme.colors.card} />
                          <Text style={styles.actionButtonText}>{t.common.accept}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionButton, styles.partialButton]}
                          onPress={() => handlePartialAccept(request.id)}
                          disabled={isRespondingToRequest}
                          activeOpacity={0.7}
                        >
                          <AlertCircle size={18} color={theme.colors.card} />
                          <Text style={styles.actionButtonText}>{t.common.partial}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionButton, styles.rejectButton]}
                          onPress={() => handleReject(request)}
                          disabled={isRespondingToRequest}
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
                  <Text style={styles.sectionTitle}>{t.hotel.requestHistory}</Text>
                  {completedRequests.map((request: CoffeeGroundsRequest) => (
                    <View key={request.id} style={styles.historyCard}>
                      {notificationsEnabled && request.confirmedPickupDate && request.assignedLogisticsPartner && (
                        <View style={styles.notificationBanner}>
                          <Bell size={20} color={theme.colors.card} />
                          <View style={styles.notificationTextContainer}>
                            <Text style={styles.notificationText}>
                              {request.assignedLogisticsPartner} {t.hotel.notificationText} {new Date(request.confirmedPickupDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}{request.confirmedPickupTimeSlot ? ` ${request.confirmedPickupTimeSlot}` : ''}
                            </Text>
                          </View>
                        </View>
                      )}
                      <View style={styles.historyHeader}>
                        <Text style={styles.historyTitle}>
                          {t.hotel.requestOf}: {request.mass} kg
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
                        {t.hotel.requested}: {new Date(request.date).toLocaleDateString()}
                      </Text>
                      {request.hotelResponse && (
                        <View style={styles.responseInfo}>
                          <Text style={styles.responseText}>
                            {t.hotel.respondedBy}: {getHotelNameTranslated(request.hotelResponse.respondedBy)}
                          </Text>
                          {request.status !== 'rejected' && (
                            <Text style={styles.responseText}>
                              {t.hotel.amount}: {request.hotelResponse.acceptedMass} kg
                            </Text>
                          )}
                          <Text style={styles.responseText}>
                            {t.hotel.date}: {new Date(request.hotelResponse.respondedAt).toLocaleDateString()}
                          </Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {coffeeRequests.length === 0 && (
                <View style={styles.emptyState}>
                  <Package size={48} color={theme.colors.textTertiary} />
                  <Text style={styles.emptyText}>{t.hotel.noRequests}</Text>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        </View>

      <Modal
        visible={partialModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPartialModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.hotel.partialAccept}</Text>
            <Text style={styles.modalSubtitle}>
              {t.hotel.additionalAmount}
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder={t.hotel.enterAmountPlaceholder}
              placeholderTextColor={theme.colors.textTertiary}
              value={partialMass}
              onChangeText={setPartialMass}
              keyboardType="numeric"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => {
                  setPartialModalVisible(false);
                  setPartialMass('');
                  setSelectedRequestId('');
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelButtonText}>{t.common.cancel}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalSubmitButton]}
                onPress={handlePartialSubmit}
                activeOpacity={0.7}
              >
                <Text style={styles.modalSubmitButtonText}>{t.common.confirm}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={additionalModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAdditionalModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.hotel.additionalCoffeeGrounds}</Text>
            <Text style={styles.modalSubtitle}>
              {t.hotel.additionalQuestion}
            </Text>

            <View style={styles.additionalButtons}>
              <TouchableOpacity
                style={[styles.additionalButton, styles.noButton]}
                onPress={handleNoAdditional}
                activeOpacity={0.7}
              >
                <Text style={styles.additionalButtonText}>{t.common.no}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.additionalButton, styles.yesButton]}
                onPress={() => {
                  setAdditionalModalVisible(false);
                  setTimeout(() => {
                    Alert.prompt(
                      t.hotel.additionalCoffeeGrounds,
                      t.hotel.additionalAmount,
                      [
                        {
                          text: t.common.cancel,
                          style: 'cancel',
                          onPress: () => {
                            setAdditionalModalVisible(false);
                            setCalendarVisible(true);
                          },
                        },
                        {
                          text: t.common.confirm,
                          onPress: (text?: string) => {
                            setTimeout(() => {
                              const additional = parseFloat(text || '0');
                              if (isNaN(additional) || additional <= 0) {
                                Alert.alert(t.hotel.invalidAmount, t.hotel.enterAmountInKg);
                                setAdditionalModalVisible(false);
                                
                                if (currentAcceptedRequest?.isUrgent) {
                                  const todayDate = new Date().toISOString();
                                  handlePickupDatesSelected([todayDate]);
                                } else {
                                  setCalendarVisible(true);
                                }
                                return;
                              }

                              const availableSpace = storage.availableSpace;
                              const currentMass = acceptedMassForCalendar;

                              if (additional <= availableSpace) {
                                const totalMass = currentMass + additional;
                                setAcceptedMassForCalendar(totalMass);
                                
                                if (currentAcceptedRequest?.isUrgent) {
                                  const todayDate = new Date().toISOString();
                                  handlePickupDatesSelected([todayDate]);
                                } else {
                                  setCalendarVisible(true);
                                }
                              } else if (availableSpace > 0) {
                                Alert.alert(
                                  t.hotel.insufficientSpace,
                                  t.hotel.warehouseSpaceAvailable.replace('{available}', availableSpace.toString()).replace('{available}', availableSpace.toString()),
                                  [
                                    {
                                      text: t.common.cancel,
                                      style: 'cancel',
                                      onPress: () => {
                                        if (currentAcceptedRequest?.isUrgent) {
                                          const todayDate = new Date().toISOString();
                                          handlePickupDatesSelected([todayDate]);
                                        } else {
                                          setCalendarVisible(true);
                                        }
                                      },
                                    },
                                    {
                                      text: t.common.accept,
                                      onPress: () => {
                                        const totalMass = currentMass + availableSpace;
                                        setAcceptedMassForCalendar(totalMass);
                                        
                                        if (currentAcceptedRequest?.isUrgent) {
                                          const todayDate = new Date().toISOString();
                                          handlePickupDatesSelected([todayDate]);
                                        } else {
                                          setCalendarVisible(true);
                                        }
                                      },
                                    },
                                  ]
                                );
                              } else {
                                Alert.alert(t.hotel.noSpaceAvailable, t.hotel.noSpaceAvailable);
                                
                                if (currentAcceptedRequest?.isUrgent) {
                                  const todayDate = new Date().toISOString();
                                  handlePickupDatesSelected([todayDate]);
                                } else {
                                  setCalendarVisible(true);
                                }
                              }
                            }, 100);
                          },
                        },
                      ],
                      'plain-text',
                      '',
                      'numeric'
                    );
                  }, 100);
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.additionalButtonText, styles.yesButtonText]}>{t.common.yes}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PickupCalendar
        visible={calendarVisible}
        onClose={() => {
          setCalendarVisible(false);
          setCurrentAcceptedRequest(null);
          setAcceptedMassForCalendar(0);
        }}
        onConfirm={handlePickupDatesSelected}
        mode="select"
        maxSelections={3}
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
  partialButton: {
    backgroundColor: theme.colors.warning,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 400,
    shadowColor: theme.colors.shadowStrong,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 8,
  },
  modalTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  modalSubtitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  modalInput: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    borderWidth: 1.5,
    borderColor: theme.colors.borderLight,
    marginBottom: theme.spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  modalCancelButton: {
    backgroundColor: theme.colors.card,
    borderWidth: 1.5,
    borderColor: theme.colors.borderLight,
  },
  modalCancelButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  modalSubmitButton: {
    backgroundColor: theme.colors.warning,
  },
  modalSubmitButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
  },
  additionalButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  additionalButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  noButton: {
    backgroundColor: theme.colors.error,
  },
  yesButton: {
    backgroundColor: theme.colors.success,
  },
  yesButtonText: {
    color: theme.colors.card,
  },
  additionalButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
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
  notificationBanner: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    shadowColor: theme.colors.shadowStrong,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 3,
  },
  notificationTextContainer: {
    flex: 1,
  },
  notificationText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.card,
    lineHeight: 20,
  },
});
