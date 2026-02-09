import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/constants/theme';

interface StorageJarProps {
  currentStock: number;
  totalCapacity: number;
}

export function StorageJar({ currentStock, totalCapacity }: StorageJarProps) {
  const fillPercentage = (currentStock / totalCapacity) * 100;
  const beansCount = Math.min(Math.floor(fillPercentage / 5), 20);

  return (
    <View style={styles.container}>
      <View style={styles.jar}>
        <View style={styles.jarTop} />
        <View style={styles.jarBody}>
          <View style={[styles.coffeeLevel, { height: `${fillPercentage}%` }]}>
            {[...Array(beansCount)].map((_, index) => (
              <View
                key={index}
                style={[
                  styles.bean,
                  {
                    left: `${(index * 37) % 80}%`,
                    top: `${(index * 13) % 80}%`,
                    transform: [{ rotate: `${(index * 33) % 360}deg` }],
                  },
                ]}
              />
            ))}
          </View>
          <View style={styles.jarGlass} />
        </View>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{currentStock} kg</Text>
          <Text style={styles.statLabel}>Current Stock</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: theme.colors.success }]}>
            {totalCapacity - currentStock} kg
          </Text>
          <Text style={styles.statLabel}>Available Space</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  jar: {
    width: 200,
    height: 300,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  jarTop: {
    width: 80,
    height: 20,
    backgroundColor: theme.colors.border,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.primaryDark,
  },
  jarBody: {
    width: 160,
    height: 280,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 3,
    borderColor: theme.colors.primaryDark,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  coffeeLevel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bean: {
    position: 'absolute',
    width: 12,
    height: 16,
    backgroundColor: theme.colors.primaryDark,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  jarGlass: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 17,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    width: '100%',
  },
  statBox: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  statValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});
