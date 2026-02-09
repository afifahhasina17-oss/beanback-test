import createContextHook from '@nkzw/create-context-hook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

export type Language = 'en' | 'zh';

interface Translations {
  common: {
    accept: string;
    reject: string;
    partial: string;
    cancel: string;
    confirm: string;
    back: string;
    next: string;
    yes: string;
    no: string;
    success: string;
    error: string;
    settings: string;
    logout: string;
    language: string;
    english: string;
    chinese: string;
    changePassword: string;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
    passwordChanged: string;
    passwordChangeError: string;
    incorrectPassword: string;
    passwordsDoNotMatch: string;
    enterCurrentPassword: string;
    enterNewPassword: string;
    enterConfirmPassword: string;
  };
  hotel: {
    requests: string;
    respondToRequests: string;
    pendingRequests: string;
    requestHistory: string;
    noRequests: string;
    acceptRequest: string;
    acceptUrgentRequest: string;
    rejectRequest: string;
    partialAccept: string;
    requestOf: string;
    coffeeGroundRequest: string;
    additionalCoffeeGrounds: string;
    additionalQuestion: string;
    additionalAmount: string;
    insufficientSpace: string;
    noSpaceAvailable: string;
    invalidAmount: string;
    invalidAmountRange: string;
    warehouseSpaceAvailable: string;
    enterAmountPlaceholder: string;
    enterAmountInKg: string;
    requestAccepted: string;
    requestRejected: string;
    requested: string;
    respondedBy: string;
    amount: string;
    date: string;
    urgentSameDay: string;
    pickupWillBe: string;
    notificationText: string;
  };
  logistics: {
    pickupRequests: string;
    acceptAndSchedule: string;
    pendingRequests: string;
    requestHistory: string;
    noPickupRequests: string;
    acceptPickupRequest: string;
    acceptUrgentPickup: string;
    rejectPickupRequest: string;
    pickupRequest: string;
    requested: string;
    respondedBy: string;
    date: string;
    pickup: string;
    urgentSameDay: string;
    pickupScheduled: string;
    pickupRejected: string;
    urgentDelivery: string;
    logDelivery: string;
    recordDeliveryDetails: string;
    gettingLocation: string;
    currentLocation: string;
    calculatedDistance: string;
    deliveryStatusUpdate: string;
    selectDeliveryStatus: string;
    proofOfDelivery: string;
    photoSignatureRequired: string;
    validatingSignature: string;
    retakePhoto: string;
    takePhoto: string;
    logDeliveryButton: string;
    logging: string;
    noteTitle: string;
    noteDistance: string;
    noteCarbon: string;
    noteVisibility: string;
    onTheWayToPickupFrom: string;
    onTheWayToTUAS: string;
    onTheWayToWoodlands: string;
    onTheWayToMalaysia: string;
    deliveryCompleted: string;
  };
  calendar: {
    schedulePickupDate: string;
    selectDates: string;
    chooseMostConvenient: string;
    selectedDates: string;
    selectedDate: string;
    confirmPickup: string;
    selectDate: string;
    selectTimeSlots: string;
    timeSlotDescription: string;
    selectTimeSlot: string;
    choose: string;
  };
  weekDays: {
    sun: string;
    mon: string;
    tue: string;
    wed: string;
    thu: string;
    fri: string;
    sat: string;
  };
}

const translations: Record<Language, Translations> = {
  en: {
    common: {
      accept: 'Accept',
      reject: 'Reject',
      partial: 'Partial',
      cancel: 'Cancel',
      confirm: 'Confirm',
      back: 'Back',
      next: 'Next',
      yes: 'Yes',
      no: 'No',
      success: 'Success',
      error: 'Error',
      settings: 'Settings',
      logout: 'Logout',
      language: 'Language',
      english: 'English',
      chinese: '中文',
      changePassword: 'Change Password',
      currentPassword: 'Current Password',
      newPassword: 'New Password',
      confirmNewPassword: 'Confirm New Password',
      passwordChanged: 'Password changed successfully',
      passwordChangeError: 'Failed to change password',
      incorrectPassword: 'Current password is incorrect',
      passwordsDoNotMatch: 'Passwords do not match',
      enterCurrentPassword: 'Enter current password',
      enterNewPassword: 'Enter new password',
      enterConfirmPassword: 'Confirm new password',
    },
    hotel: {
      requests: 'Requests',
      respondToRequests: 'Respond to coffee ground requests',
      pendingRequests: 'Pending Requests',
      requestHistory: 'Request History',
      noRequests: 'No requests yet',
      acceptRequest: 'Accept Request',
      acceptUrgentRequest: 'Accept Urgent Request',
      rejectRequest: 'Reject Request',
      partialAccept: 'Partial Accept',
      requestOf: 'Request',
      coffeeGroundRequest: "Gernise Global's Coffee Ground Request of",
      additionalCoffeeGrounds: 'Additional Coffee Grounds',
      additionalQuestion: 'Do you have additional coffee grounds to provide?',
      additionalAmount: 'How much additional coffee grounds can you provide (in kg)?',
      insufficientSpace: 'Insufficient Space',
      noSpaceAvailable: 'The warehouse is currently at full capacity.',
      invalidAmount: 'Invalid Amount',
      invalidAmountRange: 'Please enter a valid amount between 1 and {max} kg',
      warehouseSpaceAvailable: 'The warehouse only has {available} kg of space available. Would you like to provide {available} kg instead?',
      enterAmountPlaceholder: 'Enter amount in kg',
      enterAmountInKg: 'Please enter a valid amount in kg',
      requestAccepted: 'Request accepted successfully. Pickup scheduled for one of:',
      requestRejected: 'Request rejected',
      requested: 'Requested',
      respondedBy: 'Responded by',
      amount: 'Amount',
      date: 'Date',
      urgentSameDay: 'URGENT - Same Day Pickup',
      pickupWillBe: 'Pickup will be same-day.',
      notificationText: 'will pick up the coffee grounds on',
    },
    logistics: {
      pickupRequests: 'Pickup Requests',
      acceptAndSchedule: 'Accept and schedule pickups',
      pendingRequests: 'Pending Requests',
      requestHistory: 'Request History',
      noPickupRequests: 'No pickup requests yet',
      acceptPickupRequest: 'Accept Pickup Request',
      acceptUrgentPickup: 'Accept Urgent Pickup Request',
      rejectPickupRequest: 'Reject Pickup Request',
      pickupRequest: "'s Request to pick up coffee grounds",
      requested: 'Requested',
      respondedBy: 'Responded by',
      date: 'Date',
      pickup: 'Pickup',
      urgentSameDay: 'URGENT - Same Day Delivery',
      pickupScheduled: 'Pickup scheduled for',
      pickupRejected: 'Pickup request rejected',
      urgentDelivery: 'URGENT: Delivery must be done on the same day.\n\nAccept pickup from',
      logDelivery: 'Log Delivery',
      recordDeliveryDetails: 'Record delivery details',
      gettingLocation: 'Getting your location...',
      currentLocation: 'Current Location',
      calculatedDistance: 'Calculated Distance',
      deliveryStatusUpdate: 'Delivery Status Update',
      selectDeliveryStatus: 'Select delivery status',
      proofOfDelivery: 'Proof of Delivery',
      photoSignatureRequired: 'Photo must include a hand-signed signature',
      validatingSignature: 'Validating signature...',
      retakePhoto: 'Retake Photo',
      takePhoto: 'Take Photo',
      logDeliveryButton: 'Log Delivery',
      logging: 'Logging...',
      noteTitle: 'Note:',
      noteDistance: 'Distance is automatically calculated based on your current location and the selected destination.',
      noteCarbon: 'The distance travelled will be accumulated and used to calculate carbon emissions.',
      noteVisibility: 'Your delivery updates will be visible to both Gernise Global and Hotels.',
      onTheWayToPickupFrom: 'On the way to pick up from',
      onTheWayToTUAS: 'On the way to Gernise Warehouse TUAS',
      onTheWayToWoodlands: 'On the way to Gernise Warehouse Woodlands',
      onTheWayToMalaysia: 'On the way to Malaysia Warehouse',
      deliveryCompleted: 'Delivery completed',
    },
    calendar: {
      schedulePickupDate: 'Schedule Pickup Date',
      selectDates: 'Select up to 3 preferred dates. We will confirm based on driver availability and optimal route planning.',
      chooseMostConvenient: "Choose the most convenient pickup date from the hotel's preferred dates.",
      selectedDates: 'Selected Dates:',
      selectedDate: 'Selected Date:',
      confirmPickup: 'Confirm Pickup',
      selectDate: 'Select Date',
      selectTimeSlots: 'Select Time Slots',
      timeSlotDescription: 'Choose a pickup time slot for each selected date. Time slots are from 10 AM to 5 PM, excluding lunch hours (12 PM - 1 PM).',
      selectTimeSlot: 'Select Time Slot',
      choose: 'Choose',
    },
    weekDays: {
      sun: 'S',
      mon: 'M',
      tue: 'T',
      wed: 'W',
      thu: 'T',
      fri: 'F',
      sat: 'S',
    },
  },
  zh: {
    common: {
      accept: '接受',
      reject: '拒绝',
      partial: '部分接受',
      cancel: '取消',
      confirm: '确认',
      back: '返回',
      next: '下一步',
      yes: '是',
      no: '否',
      success: '成功',
      error: '错误',
      settings: '设置',
      logout: '登出',
      language: '语言',
      english: 'English',
      chinese: '中文',
      changePassword: '更改密码',
      currentPassword: '当前密码',
      newPassword: '新密码',
      confirmNewPassword: '确认新密码',
      passwordChanged: '密码已成功更改',
      passwordChangeError: '更改密码失败',
      incorrectPassword: '当前密码不正确',
      passwordsDoNotMatch: '密码不匹配',
      enterCurrentPassword: '输入当前密码',
      enterNewPassword: '输入新密码',
      enterConfirmPassword: '确认新密码',
    },
    hotel: {
      requests: '请求',
      respondToRequests: '回应咖啡渣请求',
      pendingRequests: '待处理的请求',
      requestHistory: '请求历史',
      noRequests: '暂无请求',
      acceptRequest: '接受请求',
      acceptUrgentRequest: '接受紧急请求',
      rejectRequest: '拒绝请求',
      partialAccept: '部分接受',
      requestOf: '请求',
      coffeeGroundRequest: 'Gernise Global 的咖啡渣请求',
      additionalCoffeeGrounds: '额外的咖啡渣',
      additionalQuestion: '您是否有额外的咖啡渣可以提供？',
      additionalAmount: '您可以提供多少额外的咖啡渣（以公斤为单位）？',
      insufficientSpace: '空间不足',
      noSpaceAvailable: '仓库目前已满。',
      invalidAmount: '无效数量',
      invalidAmountRange: '请输入1到{max}公斤之间的有效数量',
      warehouseSpaceAvailable: '仓库只有{available}公斤的可用空间。您想提供{available}公斤吗？',
      enterAmountPlaceholder: '输入数量（公斤）',
      enterAmountInKg: '请输入有效的数量（公斤）',
      requestAccepted: '请求已成功接受。取货时间安排在以下日期之一：',
      requestRejected: '请求已拒绝',
      requested: '请求日期',
      respondedBy: '回应者',
      amount: '数量',
      date: '日期',
      urgentSameDay: '紧急 - 当日取货',
      pickupWillBe: '取货将在当天进行。',
      notificationText: '将于以下时间取货咖啡渣：',
    },
    logistics: {
      pickupRequests: '取货请求',
      acceptAndSchedule: '接受并安排取货',
      pendingRequests: '待处理的请求',
      requestHistory: '请求历史',
      noPickupRequests: '暂无取货请求',
      acceptPickupRequest: '接受取货请求',
      acceptUrgentPickup: '接受紧急取货请求',
      rejectPickupRequest: '拒绝取货请求',
      pickupRequest: '的取货咖啡渣请求',
      requested: '请求日期',
      respondedBy: '回应者',
      date: '日期',
      pickup: '取货',
      urgentSameDay: '紧急 - 当日配送',
      pickupScheduled: '取货时间已安排在',
      pickupRejected: '取货请求已拒绝',
      urgentDelivery: '紧急：必须在当天完成配送。\n\n接受从以下地点取货：',
      logDelivery: '记录配送',
      recordDeliveryDetails: '记录配送详情',
      gettingLocation: '正在获取您的位置...',
      currentLocation: '当前位置',
      calculatedDistance: '计算的距离',
      deliveryStatusUpdate: '配送状态更新',
      selectDeliveryStatus: '选择配送状态',
      proofOfDelivery: '配送证明',
      photoSignatureRequired: '照片必须包含手写签名',
      validatingSignature: '正在验证签名...',
      retakePhoto: '重新拍照',
      takePhoto: '拍照',
      logDeliveryButton: '记录配送',
      logging: '正在记录...',
      noteTitle: '注意：',
      noteDistance: '距离会根据您当前的位置和选定的目的地自动计算。',
      noteCarbon: '行驶的距离将被累积并用于计算碳排放。',
      noteVisibility: '您的配送更新将对Gernise Global和酒店可见。',
      onTheWayToPickupFrom: '正在前往取货：',
      onTheWayToTUAS: '正在前往Gernise仓库TUAS',
      onTheWayToWoodlands: '正在前往Gernise仓库Woodlands',
      onTheWayToMalaysia: '正在前往马来西亚仓库',
      deliveryCompleted: '配送已完成',
    },
    calendar: {
      schedulePickupDate: '安排取货日期',
      selectDates: '选择最多3个首选日期。我们将根据司机可用性和最佳路线规划进行确认。',
      chooseMostConvenient: '从酒店的首选日期中选择最方便的取货日期。',
      selectedDates: '已选日期：',
      selectedDate: '已选日期：',
      confirmPickup: '确认取货',
      selectDate: '选择日期',
      selectTimeSlots: '选择时间段',
      timeSlotDescription: '为每个选定的日期选择取货时间段。时间段为上午10点至下午5点，不包括午餐时间（中午12点至下午1点）。',
      selectTimeSlot: '选择时间段',
      choose: '选择',
    },
    weekDays: {
      sun: '日',
      mon: '一',
      tue: '二',
      wed: '三',
      thu: '四',
      fri: '五',
      sat: '六',
    },
  },
};

export const [LanguageProvider, useLanguage] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [isInitialized, setIsInitialized] = useState(false);

  const languageQuery = useQuery({
    queryKey: ['language'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('language');
        return (stored as Language) || 'en';
      } catch (error) {
        console.error('Error loading language:', error);
        return 'en' as Language;
      }
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  useEffect(() => {
    if (languageQuery.status !== 'pending' && !isInitialized) {
      setIsInitialized(true);
    }
  }, [languageQuery.status, isInitialized]);

  const setLanguageMutation = useMutation({
    mutationFn: async (language: Language) => {
      await AsyncStorage.setItem('language', language);
      return language;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['language'] });
    },
  });

  const currentLanguage = languageQuery.data || 'en';
  const t = translations[currentLanguage];

  const getHotelNameTranslated = (hotelName: string | null | undefined) => {
    if (!hotelName) return hotelName;
    if (currentLanguage === 'zh') {
      if (hotelName.includes('Mandarin Oriental')) return '文華東方酒店';
      if (hotelName.includes('Marina Bay Sands')) return '滨海湾金沙';
    }
    return hotelName;
  };

  const translateStatusToEnglish = (description: string | null | undefined): string => {
    if (!description) return description || '';
    
    if (description.includes('正在前往取货') || description.includes('On the way to pick up from')) {
      if (description.includes('文華東方酒店') || description.includes('Mandarin Oriental')) {
        return 'On the way to Mandarin Oriental Hotel';
      }
      if (description.includes('滨海湾金沙') || description.includes('Marina Bay Sands')) {
        return 'On the way to Marina Bay Sands Hotel';
      }
    }
    
    const zhToEn: { [key: string]: string } = {
      '正在前往Gernise仓库TUAS': 'On the way to Gernise Warehouse TUAS',
      '正在前往Gernise仓库Woodlands': 'On the way to Gernise Warehouse Woodlands',
      '正在前往马来西亚仓库': 'On the way to Malaysia Warehouse',
      '配送已完成': 'Delivery completed',
    };

    for (const [zh, en] of Object.entries(zhToEn)) {
      if (description.includes(zh)) {
        return en;
      }
    }
    
    return description;
  };

  return {
    language: currentLanguage,
    setLanguage: setLanguageMutation.mutate,
    t,
    isLoading: !isInitialized,
    getHotelNameTranslated,
    translateStatusToEnglish,
  };
});
