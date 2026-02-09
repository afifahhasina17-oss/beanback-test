import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ImageBackground, TouchableOpacity } from 'react-native';
import { Stack } from 'expo-router';
import { Package, Leaf, Zap } from 'lucide-react-native';
import { useApp } from '@/contexts/AppContext';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { theme } from '@/constants/theme';
import { CoffeeGroundsRequest } from '@/types';

export default function AdminRequests() {
  const { coffeeRequests, addRequest, isAddingRequest } = useApp();
  const [coffeeGroundsMass, setCoffeeGroundsMass] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState<boolean>(false);

  const pendingRequests = coffeeRequests.filter((r: CoffeeGroundsRequest) => r.status === 'pending');
  const acceptedRequests = coffeeRequests.filter(
    (r: CoffeeGroundsRequest) => r.status === 'accepted' || r.status === 'partially-accepted'
  );

  const handleRequestCoffeeGrounds = () => {
    if (!coffeeGroundsMass || parseFloat(coffeeGroundsMass) <= 0) {
      Alert.alert('Error', 'Please enter a valid mass');
      return;
    }

    addRequest({
      requester: 'Gernise Global',
      mass: parseFloat(coffeeGroundsMass),
      isUrgent,
    });

    Alert.alert(
      'Success',
      isUrgent
        ? `Urgent request for ${coffeeGroundsMass} kg sent to hotels. Pickup will be same-day.`
        : `Request for ${coffeeGroundsMass} kg sent to hotels`
    );
    setCoffeeGroundsMass('');
    setIsUrgent(false);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Coffee Ground Requests',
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
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Request Coffee Grounds</Text>
              <View style={styles.requestForm}>
                <Input
                  label="Mass Required (kg)"
                  value={coffeeGroundsMass}
                  onChangeText={setCoffeeGroundsMass}
                  placeholder="Enter mass in kg"
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={styles.urgentToggle}
                  onPress={() => setIsUrgent(!isUrgent)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.checkbox, isUrgent && styles.checkboxChecked]}>
                    {isUrgent && <Zap size={16} color={theme.colors.card} />}
                  </View>
                  <View style={styles.urgentTextContainer}>
                    <Text style={styles.urgentLabel}>Urgent Request (Same-Day Pickup)</Text>
                    <Text style={styles.urgentDescription}>Hotel will not need to select pickup dates</Text>
                  </View>
                </TouchableOpacity>
                <Button
                  title={isUrgent ? "Send Urgent Request" : "Send Request to Hotels"}
                  onPress={handleRequestCoffeeGrounds}
                  loading={isAddingRequest}
                  style={styles.button}
                />
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pending Requests ({pendingRequests.length})</Text>
              {pendingRequests.length === 0 ? (
                <View style={styles.emptyState}>
                  <Package size={48} color={theme.colors.textTertiary} />
                  <Text style={styles.emptyText}>No pending requests</Text>
                </View>
              ) : (
                pendingRequests.map((request: CoffeeGroundsRequest) => (
                  <View key={request.id} style={[styles.requestCard, request.isUrgent && styles.urgentCard]}>
                    {request.isUrgent && (
                      <View style={styles.urgentBadge}>
                        <Zap size={16} color={theme.colors.card} />
                        <Text style={styles.urgentBadgeText}>URGENT - Same Day</Text>
                      </View>
                    )}
                    <View style={styles.requestHeader}>
                      <View>
                        <Text style={styles.requestRequester}>{request.requester}</Text>
                        <Text style={styles.requestDate}>
                          {new Date(request.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>
                      <Text style={styles.requestMass}>{request.mass} kg</Text>
                    </View>
                    <Text style={styles.statusBadge}>Waiting for hotel response</Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Accepted Requests ({acceptedRequests.length})</Text>
              {acceptedRequests.length === 0 ? (
                <View style={styles.emptyState}>
                  <Leaf size={48} color={theme.colors.textTertiary} />
                  <Text style={styles.emptyText}>No accepted requests yet</Text>
                </View>
              ) : (
                acceptedRequests.map((request: CoffeeGroundsRequest) => (
                  <View key={request.id} style={styles.acceptedCard}>
                    <View style={styles.requestHeader}>
                      <View>
                        <Text style={styles.requestRequester}>{request.requester}</Text>
                        <Text style={styles.requestDate}>
                          {new Date(request.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </Text>
                      </View>
                      <Text style={styles.requestMass}>
                        {request.hotelResponse?.acceptedMass || 0} kg
                      </Text>
                    </View>
                    <View style={styles.requestFooter}>
                      <Text style={styles.savingsText}>
                        Savings: {((request.hotelResponse?.acceptedMass || 0) * 0.5698).toFixed(2)} kg CO₂
                      </Text>
                      <View
                        style={[
                          styles.statusChip,
                          request.status === 'accepted'
                            ? styles.statusAccepted
                            : styles.statusPartial,
                        ]}
                      >
                        <Text style={styles.statusChipText}>
                          {request.status === 'accepted' ? 'Accepted' : 'Partially Accepted'}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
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
  scroll: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.lg,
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
  requestForm: {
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
  button: {
    marginTop: theme.spacing.md,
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
  requestCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  requestRequester: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  requestDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  requestMass: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
  },
  statusBadge: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.warning,
    fontStyle: 'italic' as const,
  },
  acceptedCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.success,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },
  requestFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savingsText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.success,
    fontWeight: theme.fontWeight.medium,
  },
  statusChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  statusAccepted: {
    backgroundColor: theme.colors.success,
  },
  statusPartial: {
    backgroundColor: theme.colors.secondary,
  },
  statusChipText: {
    color: '#FFFFFF',
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
  },
  urgentToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 2,
    borderColor: theme.colors.borderLight,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  checkboxChecked: {
    backgroundColor: theme.colors.error,
    borderColor: theme.colors.error,
  },
  urgentTextContainer: {
    flex: 1,
  },
  urgentLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  urgentDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  urgentCard: {
    borderWidth: 2,
    borderColor: theme.colors.error,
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
