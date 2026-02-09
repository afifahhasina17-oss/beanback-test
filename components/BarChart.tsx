import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { MonthlyEmissions, LogisticsEntry } from '@/types';
import { ChevronLeft, TrendingUp } from 'lucide-react-native';
import { theme } from '@/constants/theme';

interface BarChartProps {
  data: MonthlyEmissions[];
  allLogistics: LogisticsEntry[];
}

interface WeeklyEmissions {
  week: string;
  emissions: number;
  startDate: Date;
  endDate: Date;
}

export function BarChart({ data, allLogistics }: BarChartProps) {
  const [selectedMonth, setSelectedMonth] = useState<{ month: string; year: number } | null>(null);
  const [scaleAnim] = useState(new Animated.Value(1));
  const [fadeAnim] = useState(new Animated.Value(1));
  const [slideAnim] = useState(new Animated.Value(0));

  const weeklyData = useMemo(() => {
    if (!selectedMonth) return [];

    if (selectedMonth.month === 'Dec' && selectedMonth.year === 2025) {
      return [
        { week: 'Week 1', emissions: 12.3, startDate: new Date(2025, 11, 1), endDate: new Date(2025, 11, 7) },
        { week: 'Week 2', emissions: 18.7, startDate: new Date(2025, 11, 8), endDate: new Date(2025, 11, 14) },
        { week: 'Week 3', emissions: 21.5, startDate: new Date(2025, 11, 15), endDate: new Date(2025, 11, 21) },
        { week: 'Week 4', emissions: 16.8, startDate: new Date(2025, 11, 22), endDate: new Date(2025, 11, 28) },
        { week: 'Week 5', emissions: 9.2, startDate: new Date(2025, 11, 29), endDate: new Date(2025, 11, 31) },
      ];
    }

    const monthLogistics = allLogistics.filter((entry) => {
      const entryDate = new Date(entry.date);
      const entryMonth = entryDate.toLocaleDateString('en-US', { month: 'short' });
      const entryYear = entryDate.getFullYear();
      return entryMonth === selectedMonth.month && entryYear === selectedMonth.year;
    });

    const weeksMap: { [key: string]: { emissions: number; startDate: Date; endDate: Date } } = {};

    monthLogistics.forEach((entry) => {
      const entryDate = new Date(entry.date);
      const weekStart = new Date(entryDate);
      weekStart.setDate(entryDate.getDate() - entryDate.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      
      const weekKey = `${weekStart.toISOString().split('T')[0]}`;
      
      if (!weeksMap[weekKey]) {
        weeksMap[weekKey] = { emissions: 0, startDate: weekStart, endDate: weekEnd };
      }
      
      weeksMap[weekKey].emissions += entry.distance * 0.26;
    });

    return Object.entries(weeksMap)
      .map(([key, value]) => ({
        week: `Week ${Math.ceil(value.startDate.getDate() / 7)}`,
        emissions: value.emissions,
        startDate: value.startDate,
        endDate: value.endDate,
      }))
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  }, [selectedMonth, allLogistics]);

  const handleBarPress = (item: MonthlyEmissions) => {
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
    const dummyDecemberData: MonthlyEmissions = { month: 'Dec', emissions: 78.5, year: 2025 };
    const hasDec2025 = data.some(d => d.month === 'Dec' && d.year === 2025);
    if (hasDec2025 || data.length === 0) {
      return data;
    }
    return [...data, dummyDecemberData].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return new Date(`${a.month} 1, ${a.year}`).getMonth() - new Date(`${b.month} 1, ${b.year}`).getMonth();
    });
  }, [data]);

  const displayData = selectedMonth ? weeklyData : displayMonthlyData;
  const maxEmissions = Math.max(...displayData.map(d => d.emissions), 1);
  const highestEmission = Math.max(...displayData.map(d => d.emissions));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {selectedMonth && (
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <ChevronLeft size={20} color={theme.colors.error} />
            <Text style={styles.backText}>Back to Monthly</Text>
          </TouchableOpacity>
        )}
        <View style={styles.titleContainer}>
          <TrendingUp size={24} color={theme.colors.error} strokeWidth={2} />
          <Text style={styles.title}>
            {selectedMonth
              ? `${selectedMonth.month} ${selectedMonth.year} - Weekly Breakdown`
              : 'Monthly CO₂ Emissions from Transport'}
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
            <Text style={styles.yAxisLabel}>{maxEmissions.toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>{(maxEmissions * 0.75).toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>{(maxEmissions * 0.5).toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>{(maxEmissions * 0.25).toFixed(0)}</Text>
            <Text style={styles.yAxisLabel}>0</Text>
          </View>
          <View style={styles.barsContainer}>
            {displayData.map((item, index) => {
              const heightPercentage = (item.emissions / maxEmissions) * 100;
              const monthItem = item as MonthlyEmissions;
              const weekItem = item as WeeklyEmissions;
              const isHighest = item.emissions === highestEmission;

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
                        {item.emissions.toFixed(1)}
                      </Text>
                      <Text style={styles.barUnit}>kg CO₂</Text>
                    </View>
                    <View style={styles.barWrapper}>
                      <Animated.View
                        style={[
                          styles.verticalBar,
                          { height: `${heightPercentage}%` },
                          isHighest && styles.highestBar,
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
    color: theme.colors.error,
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
    color: theme.colors.error,
  },
  highestBarValue: {
    fontSize: 14,
    color: '#d32f2f',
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
    backgroundColor: theme.colors.error,
    borderRadius: 8,
    minHeight: 8,
    shadowColor: theme.colors.error,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  highestBar: {
    backgroundColor: '#d32f2f',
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
  hint: {
    fontSize: 12,
    color: theme.colors.error,
    marginTop: 16,
    textAlign: 'center',
    fontWeight: '500' as const,
  },
});
