import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { theme } from '@/constants/theme';
import { Check, ChevronDown } from 'lucide-react-native';
import { useLanguage } from '@/contexts/LanguageContext';

interface PickupCalendarProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (dates: string[], timeSlots?: { [date: string]: string }) => void;
  mode: 'select' | 'choose';
  availableDates?: string[];
  availableTimeSlots?: { [date: string]: string };
  maxSelections?: number;
}

const TIME_SLOTS = [
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 1:00 PM',
  '2:00 PM - 3:00 PM',
  '3:00 PM - 4:00 PM',
  '4:00 PM - 5:00 PM',
];

export default function PickupCalendar({
  visible,
  onClose,
  onConfirm,
  mode,
  availableDates = [],
  availableTimeSlots = {},
  maxSelections = 3,
}: PickupCalendarProps) {
  const { t } = useLanguage();
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState<{ [date: string]: string }>({});
  const [openDropdownDate, setOpenDropdownDate] = useState<string>('');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [step, setStep] = useState<'dates' | 'timeslots'>('dates');

  const monthStart = useMemo(() => {
    return new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  }, [currentMonth]);

  const startDate = useMemo(() => {
    const start = new Date(monthStart);
    start.setDate(start.getDate() - start.getDay());
    return start;
  }, [monthStart]);

  const calendarDays = useMemo(() => {
    const days: Date[] = [];
    const current = new Date(startDate);
    
    for (let i = 0; i < 42; i++) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  }, [startDate]);

  const formatDateStr = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const isDateAvailable = (date: Date) => {
    const dateStr = formatDateStr(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (mode === 'choose') {
      return availableDates.includes(dateStr);
    }
    
    return date >= today;
  };

  const isDateSelected = (date: Date) => {
    const dateStr = formatDateStr(date);
    return selectedDates.includes(dateStr);
  };

  const isDateInCurrentMonth = (date: Date) => {
    return date.getMonth() === currentMonth.getMonth();
  };

  const handleDatePress = (date: Date) => {
    if (!isDateAvailable(date)) return;

    const dateStr = formatDateStr(date);
    
    if (mode === 'choose') {
      setSelectedDates([dateStr]);
    } else {
      if (selectedDates.includes(dateStr)) {
        setSelectedDates(selectedDates.filter(d => d !== dateStr));
      } else {
        if (selectedDates.length < maxSelections) {
          setSelectedDates([...selectedDates, dateStr]);
        }
      }
    }
  };

  const handleChooseDates = () => {
    if (selectedDates.length === maxSelections) {
      setStep('timeslots');
    }
  };

  const handleConfirm = () => {
    if (selectedDates.length > 0) {
      if (mode === 'select') {
        const allHaveTimeSlots = selectedDates.every(date => selectedTimeSlots[date]);
        if (!allHaveTimeSlots) {
          return;
        }
        onConfirm(selectedDates, selectedTimeSlots);
      } else {
        onConfirm(selectedDates);
      }
      setSelectedDates([]);
      setSelectedTimeSlots({});
      setOpenDropdownDate('');
      setStep('dates');
      onClose();
    }
  };

  const handleBackToDates = () => {
    setStep('dates');
    setSelectedTimeSlots({});
    setOpenDropdownDate('');
  };

  const handleCancel = () => {
    setSelectedDates([]);
    setSelectedTimeSlots({});
    setOpenDropdownDate('');
    setStep('dates');
    onClose();
  };

  const formatMonthYear = () => {
    return currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const goToPreviousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const formatSelectedDates = () => {
    return selectedDates.map(dateStr => {
      const [year, month, day] = dateStr.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      const dateFormat = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const timeSlot = mode === 'choose' ? availableTimeSlots[dateStr] : selectedTimeSlots[dateStr];
      return timeSlot ? `${dateFormat} (${timeSlot})` : dateFormat;
    }).join(', ');
  };

  const handleTimeSlotSelect = (dateStr: string, timeSlot: string) => {
    setSelectedTimeSlots(prev => ({
      ...prev,
      [dateStr]: timeSlot,
    }));
    setOpenDropdownDate('');
  };

  const allTimeSlotsSelected = mode === 'select' && selectedDates.length > 0 && selectedDates.every(date => selectedTimeSlots[date]);
  const canChooseDates = mode === 'select' && selectedDates.length === maxSelections;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {step === 'dates' ? (
            <>
              <Text style={styles.modalTitle}>{t.calendar.schedulePickupDate}</Text>
              <Text style={styles.modalSubtitle}>
                {mode === 'select' 
                  ? t.calendar.selectDates
                  : t.calendar.chooseMostConvenient
                }
              </Text>

              <View style={styles.calendarHeader}>
            <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
              <Text style={styles.navButtonText}>{'<'}</Text>
            </TouchableOpacity>
            <Text style={styles.monthYearText}>{formatMonthYear()}</Text>
            <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
              <Text style={styles.navButtonText}>{'>'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.weekDays}>
            {[t.weekDays.sun, t.weekDays.mon, t.weekDays.tue, t.weekDays.wed, t.weekDays.thu, t.weekDays.fri, t.weekDays.sat].map((day, index) => (
              <View key={index} style={styles.weekDay}>
                <Text style={styles.weekDayText}>{day}</Text>
              </View>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarDays.map((date, index) => {
              const isAvailable = isDateAvailable(date);
              const isSelected = isDateSelected(date);
              const isCurrentMonth = isDateInCurrentMonth(date);

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCell,
                    !isCurrentMonth && styles.dayCellOtherMonth,
                    isSelected && styles.dayCellSelected,
                    !isAvailable && styles.dayCellDisabled,
                  ]}
                  onPress={() => handleDatePress(date)}
                  disabled={!isAvailable}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayText,
                      !isCurrentMonth && styles.dayTextOtherMonth,
                      isSelected && styles.dayTextSelected,
                      !isAvailable && styles.dayTextDisabled,
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                  {isSelected && (
                    <View style={styles.checkmark}>
                      <Check size={14} color={theme.colors.card} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

              {selectedDates.length > 0 && (
                <View style={styles.selectedInfo}>
                  <Text style={styles.selectedLabel}>
                    {mode === 'select' ? t.calendar.selectedDates : t.calendar.selectedDate}
                  </Text>
                  <Text style={styles.selectedDates}>{formatSelectedDates()}</Text>
                </View>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={handleCancel}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>{t.common.cancel}</Text>
                </TouchableOpacity>

                {mode === 'select' ? (
                  <TouchableOpacity
                    style={[
                      styles.modalButton,
                      styles.confirmButton,
                      !canChooseDates && styles.confirmButtonDisabled,
                    ]}
                    onPress={handleChooseDates}
                    disabled={!canChooseDates}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.confirmButtonText,
                        !canChooseDates && styles.confirmButtonTextDisabled,
                      ]}
                    >
                      {t.calendar.choose || 'Choose'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.modalButton,
                      styles.confirmButton,
                      selectedDates.length === 0 && styles.confirmButtonDisabled,
                    ]}
                    onPress={handleConfirm}
                    disabled={selectedDates.length === 0}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.confirmButtonText,
                        selectedDates.length === 0 && styles.confirmButtonTextDisabled,
                      ]}
                    >
                      {t.calendar.selectDate}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.modalTitle}>{t.calendar.selectTimeSlots}</Text>
              <Text style={styles.modalSubtitle}>{t.calendar.timeSlotDescription}</Text>
              
              <ScrollView style={styles.timeSlotsScrollView} showsVerticalScrollIndicator={false}>
                {selectedDates.map(dateStr => {
                  const [year, month, day] = dateStr.split('-');
                  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                  const dateFormat = date.toLocaleDateString('en-US', { 
                    weekday: 'short',
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                  });

                  return (
                    <View key={dateStr} style={styles.timeSlotRow}>
                      <Text style={styles.timeSlotDateLabel}>{dateFormat}</Text>
                      <TouchableOpacity
                        style={styles.timeSlotDropdown}
                        onPress={() => setOpenDropdownDate(openDropdownDate === dateStr ? '' : dateStr)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.timeSlotDropdownText,
                            !selectedTimeSlots[dateStr] && styles.timeSlotDropdownPlaceholder,
                          ]}
                        >
                          {selectedTimeSlots[dateStr] || t.calendar.selectTimeSlot}
                        </Text>
                        <ChevronDown size={18} color={theme.colors.textSecondary} />
                      </TouchableOpacity>

                      {openDropdownDate === dateStr && (
                        <View style={styles.timeSlotDropdownMenu}>
                          <ScrollView style={styles.timeSlotDropdownList} nestedScrollEnabled>
                            {TIME_SLOTS.map(slot => (
                              <TouchableOpacity
                                key={slot}
                                style={[
                                  styles.timeSlotOption,
                                  selectedTimeSlots[dateStr] === slot && styles.timeSlotOptionSelected,
                                ]}
                                onPress={() => handleTimeSlotSelect(dateStr, slot)}
                                activeOpacity={0.7}
                              >
                                <Text
                                  style={[
                                    styles.timeSlotOptionText,
                                    selectedTimeSlots[dateStr] === slot && styles.timeSlotOptionTextSelected,
                                  ]}
                                >
                                  {slot}
                                </Text>
                                {selectedTimeSlots[dateStr] === slot && (
                                  <Check size={16} color={theme.colors.primary} />
                                )}
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={handleBackToDates}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>{t.common.back || 'Back'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.confirmButton,
                    !allTimeSlotsSelected && styles.confirmButtonDisabled,
                  ]}
                  onPress={handleConfirm}
                  disabled={!allTimeSlotsSelected}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.confirmButtonText,
                      !allTimeSlotsSelected && styles.confirmButtonTextDisabled,
                    ]}
                  >
                    {t.calendar.confirmPickup}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 450,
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
    lineHeight: 20,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  navButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
  },
  navButtonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
  },
  monthYearText: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  weekDays: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm,
  },
  weekDay: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  weekDayText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: theme.spacing.lg,
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    borderRadius: theme.borderRadius.md,
    marginVertical: 2,
  },
  dayCellOtherMonth: {
    opacity: 0.4,
  },
  dayCellSelected: {
    backgroundColor: theme.colors.primary,
  },
  dayCellDisabled: {
    opacity: 0.3,
  },
  dayText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.text,
  },
  dayTextOtherMonth: {
    color: theme.colors.textTertiary,
  },
  dayTextSelected: {
    color: theme.colors.card,
    fontWeight: theme.fontWeight.bold,
  },
  dayTextDisabled: {
    color: theme.colors.textTertiary,
  },
  checkmark: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 10,
    padding: 1,
  },
  selectedInfo: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.lg,
  },
  selectedLabel: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  selectedDates: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.primary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  modalButton: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  cancelButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  confirmButton: {
    backgroundColor: theme.colors.primary,
  },
  confirmButtonDisabled: {
    backgroundColor: theme.colors.surface,
    opacity: 0.5,
  },
  confirmButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
  },
  confirmButtonTextDisabled: {
    color: theme.colors.textTertiary,
  },
  timeSlotsScrollView: {
    maxHeight: 400,
    marginBottom: theme.spacing.lg,
  },
  timeSlotRow: {
    marginBottom: theme.spacing.md,
  },
  timeSlotDateLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  timeSlotDropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.borderLight,
  },
  timeSlotDropdownText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    flex: 1,
  },
  timeSlotDropdownPlaceholder: {
    color: theme.colors.textTertiary,
  },
  timeSlotDropdownMenu: {
    marginTop: theme.spacing.xs,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.borderLight,
    maxHeight: 200,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  timeSlotDropdownList: {
    maxHeight: 200,
  },
  timeSlotOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  timeSlotOptionSelected: {
    backgroundColor: theme.colors.accent,
  },
  timeSlotOptionText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
  },
  timeSlotOptionTextSelected: {
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.semibold,
  },
});
