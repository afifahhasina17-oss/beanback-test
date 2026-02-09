import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { CoffeeGroundsRequest } from '@/types';
import { ChevronLeft, Leaf } from 'lucide-react-native';
import { theme } from '@/constants/theme';

interface EmissionsSavedChartProps {
  data: CoffeeGroundsRequest[];
}

interface MonthlyData {
  month: string;
  saved: number;
  year: number;
  mass: number;
}

interface WeeklyData {
  week: string;
  saved: number;
  startDate: Date;
  endDate: Date;
  mass: number;
}

const INCINERATION_FACTOR = 0.5698;

export function EmissionsSavedChart({ data }: EmissionsSavedChartProps) {
  const [selectedMonth, setSelectedMonth] = useState<{ month: string; year: number } | null>(null);
  const [scaleAnim] = useState(new Animated.Value(1));
  const [fadeAnim] = useState(new Animated.Value(1));
  const [slideAnim] = useState(new Animated.Value(0));

  const monthlyData = useMemo(() => {
    const monthsMap: { [key: string]: { saved: number; mass: number } } = {};

    const acceptedRequests = data.filter(
      (r) => r.status === 'accepted' || r.status === 'partially-accepted'
    );

    acceptedRequests.forEach((request) => {
      const date = new Date(request.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const mass = request.hotelResponse?.acceptedMass || 0;
      const saved = mass * INCINERATION_FACTOR;

      if (!monthsMap[monthKey]) {
        monthsMap[monthKey] = { saved: 0, mass: 0 };
      }
      monthsMap[monthKey].saved += saved;
      monthsMap[monthKey].mass += mass;
    });

    return Object.entries(monthsMap)
      .map(([monthKey, value]) => {
        const [year, month] = monthKey.split('-');
        return {
          month: new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', {
            month: 'short',
          }),
          saved: value.saved,
          year: parseInt(year),
          mass: value.mass,
        };
      })
      .sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return (
          new Date(`${a.month} 1, ${a.year}`).getMonth() -
          new Date(`${b.month} 1, ${b.year}`).getMonth()
        );
      });
  }, [data]);

  const weeklyData = useMemo(() => {
    if (!selectedMonth) return [];

    if (selectedMonth.month === 'Dec' && selectedMonth.year === 2025) {
      return [
        { week: 'Week 1', saved: 34.2, startDate: new Date(2025, 11, 1), endDate: new Date(2025, 11, 7), mass: 60 },
        { week: 'Week 2', saved: 51.3, startDate: new Date(2025, 11, 8), endDate: new Date(2025, 11, 14), mass: 90 },
        { week: 'Week 3', saved: 59.8, startDate: new Date(2025, 11, 15), endDate: new Date(2025, 11, 21), mass: 105 },
        { week: 'Week 4', saved: 45.6, startDate: new Date(2025, 11, 22), endDate: new Date(2025, 11, 28), mass: 80 },
        { week: 'Week 5', saved: 14.2, startDate: new Date(2025, 11, 29), endDate: new Date(2025, 11, 31), mass: 25 },
      ];
    }

    const acceptedRequests = data.filter((r) => {
      const date = new Date(r.date);
      const requestMonth = date.toLocaleDateString('en-US', { month: 'short' });
      const requestYear = date.getFullYear();
      return (
        (r.status === 'accepted' || r.status === 'partially-accepted') &&
        requestMonth === selectedMonth.month &&
        requestYear === selectedMonth.year
      );
    });

    const weeksMap: { [key: string]: { saved: number; mass: number; startDate: Date; endDate: Date } } = {};

    acceptedRequests.forEach((request) => {
      const date = new Date(request.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);

      const weekKey = `${weekStart.toISOString().split('T')[0]}`;

      const mass = request.hotelResponse?.acceptedMass || 0;
      const saved = mass * INCINERATION_FACTOR;

      if (!weeksMap[weekKey]) {
        weeksMap[weekKey] = { saved: 0, mass: 0, startDate: weekStart, endDate: weekEnd };
      }

      weeksMap[weekKey].saved += saved;
      weeksMap[weekKey].mass += mass;
    });

    return Object.entries(weeksMap)
      .map(([key, value]) => ({
        week: `Week ${Math.ceil(value.startDate.getDate() / 7)}`,
        saved: value.saved,
        startDate: value.startDate,
        endDate: value.endDate,
        mass: value.mass,
      }))
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  }, [selectedMonth, data]);

  const handleBarPress = (item: MonthlyData) => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -50,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSelectedMonth({ month: item.month, year: item.year });
      slideAnim.setValue(50);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleBackPress = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 50,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSelectedMonth(null);
      slideAnim.setValue(-50);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const displayMonthlyData = useMemo(() => {
    const dummyDecemberData: MonthlyData = { month: 'Dec', saved: 205.4, year: 2025, mass: 360 };
    const hasDec2025 = monthlyData.some(d => d.month === 'Dec' && d.year === 2025);
    if (hasDec2025 || monthlyData.length === 0) {
      return monthlyData;
    }
    return [...monthlyData, dummyDecemberData].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return new Date(`${a.month} 1, ${a.year}`).getMonth() - new Date(`${b.month} 1, ${b.year}`).getMonth();
    });
  }, [monthlyData]);

  const displayData = selectedMonth ? weeklyData : displayMonthlyData;
  const maxSaved = Math.max(...displayData.map((d) => d.saved), 1);
  const highestSaved = Math.max(...displayData.map((d) => d.saved));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {selectedMonth && (
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <ChevronLeft size={20} color={theme.colors.success} />
            <Text style={styles.backText}>Back to Monthly</Text>
          </TouchableOpacity>
        )}
        <View style={styles.titleContainer}>
          <Leaf size={24} color={theme.colors.success} strokeWidth={2} />
          <Text style={styles.title}>
            {selectedMonth
              ? `${selectedMonth.month} ${selectedMonth.year} - Weekly Breakdown`
              : 'CO₂ Emissions Saved from Repurposing'}
          </Text>
        </View>
      </View>
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateX: slideAnim }], flex: 1 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
        <View style={styles.chartContainer}>
          <View style={styles.yAxisContainer}>
            <Text style={styles.yAxisLabel}>{maxSaved.toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>{(maxSaved * 0.75).toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>{(maxSaved * 0.5).toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>{(maxSaved * 0.25).toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>0</Text>
          </View>
          <View style={styles.barsContainer}>
            {displayData.map((item, index) => {
              const heightPercentage = (item.saved / maxSaved) * 100;
              const monthItem = item as MonthlyData;
              const weekItem = item as WeeklyData;
              const isHighest = item.saved === highestSaved;

              return (
                <View key={index} style={styles.barColumn}>
                  <TouchableOpacity
                    style={[styles.barTouchable, { height: 200 }]}
                    onPress={() => !selectedMonth && handleBarPress(monthItem)}
                    activeOpacity={selectedMonth ? 1 : 0.6}
                    disabled={selectedMonth !== null}
                  >
                    <View style={styles.barValueContainer}>
                      <Text style={[styles.barValue, isHighest && styles.highestBarValue]}>
                        {item.saved.toFixed(1)}
                      </Text>
                      <Text style={styles.barUnit}>kg CO₂</Text>
                    </View>
                    <View style={styles.barWrapper}>
                      <Animated.View
                        style={[
                          styles.verticalBar,
                          isHighest && styles.highestBar,
                          { height: `${heightPercentage}%` },
                          !selectedMonth && { transform: [{ scaleY: scaleAnim }] },
                        ]}
                      />
                    </View>
                  </TouchableOpacity>
                  <View style={styles.xAxisLabels}>
                    <Text style={styles.monthLabel}>
                      {selectedMonth ? weekItem.week : monthItem.month}
                    </Text>
                    {selectedMonth ? (
                      <Text style={styles.dateLabel}>
                        {weekItem.startDate.getDate()}-{weekItem.endDate.getDate()}
                      </Text>
                    ) : (
                      <Text style={styles.yearLabel}>{monthItem.year}</Text>
                    )}
                    <Text style={styles.massLabel}>{item.mass.toFixed(0)}kg grounds</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
        </ScrollView>
      </Animated.View>
      {!selectedMonth && displayData.length > 0 && (
        <Text style={styles.hint}>💡 Tap any bar to see weekly breakdown</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: theme.colors.success,
    marginLeft: 4,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: theme.colors.text,
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: 8,
  },
  yAxisContainer: {
    height: 200,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 8,
    marginRight: 8,
  },
  yAxisLabel: {
    fontSize: 10,
    color: theme.colors.textTertiary,
    fontWeight: '500' as const,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  barColumn: {
    alignItems: 'center',
  },
  barTouchable: {
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: 60,
  },
  barValueContainer: {
    marginBottom: 6,
    alignItems: 'center',
  },
  barValue: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: theme.colors.success,
  },
  highestBarValue: {
    fontSize: 14,
    color: '#2e7d32',
  },
  barUnit: {
    fontSize: 9,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  barWrapper: {
    width: 50,
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },
  verticalBar: {
    width: '100%',
    backgroundColor: theme.colors.success,
    borderRadius: 8,
    minHeight: 8,
    shadowColor: theme.colors.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  highestBar: {
    backgroundColor: '#2e7d32',
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 5,
  },
  xAxisLabels: {
    marginTop: 8,
    alignItems: 'center',
    width: 60,
  },
  monthLabel: {
    fontSize: 13,
    color: theme.colors.text,
    fontWeight: '700' as const,
    marginBottom: 2,
  },
  yearLabel: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  dateLabel: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  massLabel: {
    fontSize: 9,
    color: theme.colors.textTertiary,
  },
  hint: {
    fontSize: 12,
    color: theme.colors.success,
    marginTop: 16,
    textAlign: 'center',
    fontWeight: '500' as const,
  },
});
