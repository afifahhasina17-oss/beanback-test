import createContextHook from '@nkzw/create-context-hook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useEffect, useState } from 'react';
import { CoffeeGroundsRequest, LogisticsEntry, MonthlyEmissions, LogisticsPickupRequest } from '@/types';
import { useAuth } from './AuthContext';

const CARBON_EMISSION_FACTOR = 0.26;
const INCINERATION_FACTOR = 0.5698;

export const [AppProvider, useApp] = createContextHook(() => {
  const queryClient = useQueryClient();
  const { hotelName } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);

  const requestsQuery = useQuery({
    queryKey: ['coffeeRequests'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('coffeeRequests');
        return stored ? JSON.parse(stored) : [];
      } catch (error) {
        console.error('Error loading requests:', error);
        return [];
      }
    },
    staleTime: 5000,
  });

  const logisticsQuery = useQuery({
    queryKey: ['logistics'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('logistics');
        return stored ? JSON.parse(stored) : [];
      } catch (error) {
        console.error('Error loading logistics:', error);
        return [];
      }
    },
    staleTime: 5000,
  });

  const storageQuery = useQuery({
    queryKey: ['storage'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('storage');
        return stored ? JSON.parse(stored) : { totalCapacity: 1000, currentStock: 0, availableSpace: 1000 };
      } catch (error) {
        console.error('Error loading storage:', error);
        return { totalCapacity: 1000, currentStock: 0, availableSpace: 1000 };
      }
    },
    staleTime: 5000,
  });

  const pickupRequestsQuery = useQuery({
    queryKey: ['pickupRequests'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('pickupRequests');
        return stored ? JSON.parse(stored) : [];
      } catch (error) {
        console.error('Error loading pickup requests:', error);
        return [];
      }
    },
    staleTime: 5000,
  });

  const notificationsQuery = useQuery({
    queryKey: ['notificationsEnabled'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('notificationsEnabled');
        return stored ? JSON.parse(stored) : true;
      } catch (error) {
        console.error('Error loading notifications preference:', error);
        return true;
      }
    },
    staleTime: 5000,
  });

  useEffect(() => {
    const allLoaded = !requestsQuery.isLoading && !logisticsQuery.isLoading && !storageQuery.isLoading && !pickupRequestsQuery.isLoading && !notificationsQuery.isLoading;
    if (allLoaded && !isInitialized) {
      setIsInitialized(true);
    }
  }, [requestsQuery.isLoading, logisticsQuery.isLoading, storageQuery.isLoading, pickupRequestsQuery.isLoading, notificationsQuery.isLoading, isInitialized]);

  const addRequestMutation = useMutation({
    mutationFn: async (request: Omit<CoffeeGroundsRequest, 'id' | 'date' | 'status'>) => {
      const requests = requestsQuery.data || [];
      const newRequest: CoffeeGroundsRequest = {
        ...request,
        id: Date.now().toString(),
        date: new Date().toISOString(),
        status: 'pending',
        isUrgent: request.isUrgent || false,
      };
      const updated = [...requests, newRequest];
      await AsyncStorage.setItem('coffeeRequests', JSON.stringify(updated));
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coffeeRequests'] });
    },
  });

  const addLogisticsMutation = useMutation({
    mutationFn: async (entry: Omit<LogisticsEntry, 'id' | 'date'> & { proofOfDelivery?: string }) => {
      const logistics = logisticsQuery.data || [];
      const pickupRequests = pickupRequestsQuery.data || [];
      
      const newEntry: LogisticsEntry = {
        ...entry,
        id: Date.now().toString(),
        date: new Date().toISOString(),
      };
      const updated = [...logistics, newEntry];
      await AsyncStorage.setItem('logistics', JSON.stringify(updated));
      
      if (entry.proofOfDelivery && entry.relatedPickupRequestId) {
        const updatedPickupRequests = pickupRequests.map((r: LogisticsPickupRequest) =>
          r.id === entry.relatedPickupRequestId
            ? { ...r, proofOfDelivery: entry.proofOfDelivery }
            : r
        );
        await AsyncStorage.setItem('pickupRequests', JSON.stringify(updatedPickupRequests));
      }
      
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logistics'] });
      queryClient.invalidateQueries({ queryKey: ['pickupRequests'] });
    },
  });

  const respondToRequestMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      acceptedMass,
      respondedBy,
      proposedPickupDates,
      proposedPickupTimeSlots,
    }: {
      id: string;
      status: 'accepted' | 'partially-accepted' | 'rejected';
      acceptedMass: number;
      respondedBy: string;
      proposedPickupDates?: string[];
      proposedPickupTimeSlots?: { [date: string]: string };
    }) => {
      const requests = requestsQuery.data || [];
      const storage = storageQuery.data || { totalCapacity: 1000, currentStock: 0, availableSpace: 1000 };
      const currentRequest = requests.find((r: CoffeeGroundsRequest) => r.id === id);
      
      if (!currentRequest) return requests;

      let updatedRequests = [...requests];
      
      if (status === 'accepted') {
        updatedRequests = updatedRequests.map((r: CoffeeGroundsRequest) =>
          r.id === id
            ? {
                ...r,
                status,
                assignedToHotel: hotelName || respondedBy,
                hotelResponse: {
                  respondedBy,
                  acceptedMass,
                  respondedAt: new Date().toISOString(),
                },
              }
            : r
        );
      } else if (status === 'partially-accepted') {
        updatedRequests = updatedRequests.map((r: CoffeeGroundsRequest) =>
          r.id === id
            ? {
                ...r,
                status,
                assignedToHotel: hotelName || respondedBy,
                hotelResponse: {
                  respondedBy,
                  acceptedMass,
                  respondedAt: new Date().toISOString(),
                },
              }
            : r
        );
        
        const remainingMass = currentRequest.mass - acceptedMass;
        if (remainingMass > 0) {
          const existingHotels = requests
            .filter((r: CoffeeGroundsRequest) => r.status !== 'pending' && r.assignedToHotel)
            .map((r: CoffeeGroundsRequest) => r.assignedToHotel);
          
          const excludeHotels = [...new Set([...existingHotels, hotelName || respondedBy])];
          
          const newRequest: CoffeeGroundsRequest = {
            id: Date.now().toString(),
            requester: 'Gernise Global',
            mass: remainingMass,
            date: new Date().toISOString(),
            status: 'pending',
            remainingMass: remainingMass,
            excludeHotels,
          };
          updatedRequests = [...updatedRequests, newRequest];
        }
      } else if (status === 'rejected') {
        updatedRequests = updatedRequests.map((r: CoffeeGroundsRequest) =>
          r.id === id
            ? {
                ...r,
                status,
                hotelResponse: {
                  respondedBy,
                  acceptedMass: 0,
                  respondedAt: new Date().toISOString(),
                },
              }
            : r
        );
      }
      
      if (status === 'accepted' || status === 'partially-accepted') {
        const pickupRequests = pickupRequestsQuery.data || [];
        const existingPickupRequest = pickupRequests.find(
          (r: LogisticsPickupRequest) => r.relatedRequestId === id && r.hotelName === (hotelName || respondedBy)
        );

        const previousMass = currentRequest.hotelResponse?.acceptedMass || 0;
        const massIncrease = acceptedMass - previousMass;

        const newStorage = {
          ...storage,
          currentStock: storage.currentStock + massIncrease,
          availableSpace: storage.availableSpace - massIncrease,
        };
        await AsyncStorage.setItem('storage', JSON.stringify(newStorage));

        let updatedPickupRequests;
        if (existingPickupRequest) {
          updatedPickupRequests = pickupRequests.map((r: LogisticsPickupRequest) =>
            r.id === existingPickupRequest.id
              ? { 
                  ...r, 
                  mass: acceptedMass, 
                  proposedPickupDates: proposedPickupDates || r.proposedPickupDates,
                  proposedPickupTimeSlots: proposedPickupTimeSlots || r.proposedPickupTimeSlots,
                  isUrgent: currentRequest.isUrgent || false 
                }
              : r
          );
        } else {
          const newPickupRequest: LogisticsPickupRequest = {
            id: Date.now().toString(),
            hotelName: hotelName || respondedBy,
            mass: acceptedMass,
            date: new Date().toISOString(),
            status: 'pending',
            relatedRequestId: id,
            proposedPickupDates,
            proposedPickupTimeSlots,
            isUrgent: currentRequest.isUrgent || false,
          };
          updatedPickupRequests = [...pickupRequests, newPickupRequest];
        }
        await AsyncStorage.setItem('pickupRequests', JSON.stringify(updatedPickupRequests));
      }
      
      await AsyncStorage.setItem('coffeeRequests', JSON.stringify(updatedRequests));
      return updatedRequests;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coffeeRequests'] });
      queryClient.invalidateQueries({ queryKey: ['storage'] });
      queryClient.invalidateQueries({ queryKey: ['pickupRequests'] });
    },
  });

  const respondToPickupRequestMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      respondedBy,
      selectedPickupDate,
      selectedPickupTimeSlot,
    }: {
      id: string;
      status: 'accepted' | 'rejected';
      respondedBy: string;
      selectedPickupDate?: string;
      selectedPickupTimeSlot?: string;
    }) => {
      const pickupRequests = pickupRequestsQuery.data || [];
      const coffeeRequests = requestsQuery.data || [];
      const currentRequest = pickupRequests.find((r: LogisticsPickupRequest) => r.id === id);
      
      if (!currentRequest) return pickupRequests;

      let updatedPickupRequests = [...pickupRequests];
      
      if (status === 'accepted') {
        updatedPickupRequests = updatedPickupRequests.map((r: LogisticsPickupRequest) =>
          r.id === id
            ? {
                ...r,
                status,
                assignedToLogistics: respondedBy,
                confirmedPickupDate: selectedPickupDate,
                confirmedPickupTimeSlot: selectedPickupTimeSlot,
                logisticsResponse: {
                  respondedBy,
                  respondedAt: new Date().toISOString(),
                  selectedPickupDate,
                  selectedPickupTimeSlot,
                },
              }
            : r
        );

        const updatedCoffeeRequests = coffeeRequests.map((r: CoffeeGroundsRequest) =>
          r.id === currentRequest.relatedRequestId
            ? {
                ...r,
                confirmedPickupDate: selectedPickupDate,
                confirmedPickupTimeSlot: selectedPickupTimeSlot,
                assignedLogisticsPartner: respondedBy,
              }
            : r
        );
        await AsyncStorage.setItem('coffeeRequests', JSON.stringify(updatedCoffeeRequests));
      } else if (status === 'rejected') {
        const existingLogistics = pickupRequests
          .filter((r: LogisticsPickupRequest) => r.status === 'accepted' && r.assignedToLogistics)
          .map((r: LogisticsPickupRequest) => r.assignedToLogistics);
        
        const shouldCreateNewRequest = !existingLogistics.includes(respondedBy);
        
        updatedPickupRequests = updatedPickupRequests.map((r: LogisticsPickupRequest) =>
          r.id === id
            ? {
                ...r,
                status,
                logisticsResponse: {
                  respondedBy,
                  respondedAt: new Date().toISOString(),
                },
              }
            : r
        );
        
        if (shouldCreateNewRequest) {
          const newPickupRequest: LogisticsPickupRequest = {
            id: (Date.now() + 1).toString(),
            hotelName: currentRequest.hotelName,
            mass: currentRequest.mass,
            date: new Date().toISOString(),
            status: 'pending',
            relatedRequestId: currentRequest.relatedRequestId,
            excludeLogistics: [respondedBy],
            isUrgent: currentRequest.isUrgent || false,
            proposedPickupDates: currentRequest.proposedPickupDates,
            proposedPickupTimeSlots: currentRequest.proposedPickupTimeSlots,
          };
          updatedPickupRequests = [...updatedPickupRequests, newPickupRequest];
        }
      }
      
      await AsyncStorage.setItem('pickupRequests', JSON.stringify(updatedPickupRequests));
      return updatedPickupRequests;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pickupRequests'] });
      queryClient.invalidateQueries({ queryKey: ['coffeeRequests'] });
    },
  });

  const coffeeRequests = useMemo(() => requestsQuery.data || [], [requestsQuery.data]);
  const logistics = useMemo(() => logisticsQuery.data || [], [logisticsQuery.data]);
  const pickupRequests = useMemo(() => pickupRequestsQuery.data || [], [pickupRequestsQuery.data]);

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const currentMonthEmissions = useMemo(() => {
    const filtered = logistics.filter((entry: LogisticsEntry) => {
      const entryDate = new Date(entry.date);
      return entryDate.getMonth() === currentMonth && entryDate.getFullYear() === currentYear;
    });
    return filtered.reduce((sum: number, entry: LogisticsEntry) => sum + entry.distance * CARBON_EMISSION_FACTOR, 0);
  }, [logistics, currentMonth, currentYear]);

  const totalEmissionsSaved = useMemo(() => {
    const acceptedRequests = coffeeRequests.filter(
      (r: CoffeeGroundsRequest) => r.status === 'accepted' || r.status === 'partially-accepted'
    );
    return acceptedRequests.reduce(
      (sum: number, request: CoffeeGroundsRequest) =>
        sum + (request.hotelResponse?.acceptedMass || 0) * INCINERATION_FACTOR,
      0
    );
  }, [coffeeRequests]);

  const monthlyEmissionsData = useMemo(() => {
    const monthsMap: { [key: string]: number } = {};

    logistics.forEach((entry: LogisticsEntry) => {
      const entryDate = new Date(entry.date);
      const monthKey = `${entryDate.getFullYear()}-${String(entryDate.getMonth() + 1).padStart(2, '0')}`;
      if (!monthsMap[monthKey]) {
        monthsMap[monthKey] = 0;
      }
      monthsMap[monthKey] += entry.distance * CARBON_EMISSION_FACTOR;
    });

    const months: MonthlyEmissions[] = Object.entries(monthsMap)
      .map(([monthKey, emissions]) => {
        const [year, month] = monthKey.split('-');
        return {
          month: new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', { month: 'short' }),
          emissions,
          year: parseInt(year),
        };
      })
      .sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return new Date(`${a.month} 1, ${a.year}`).getMonth() - new Date(`${b.month} 1, ${b.year}`).getMonth();
      });

    return months;
  }, [logistics]);

  const annualEmissions = useMemo(() => {
    const filtered = logistics.filter((entry: LogisticsEntry) => {
      const entryDate = new Date(entry.date);
      return entryDate.getFullYear() === currentYear;
    });
    return filtered.reduce((sum: number, entry: LogisticsEntry) => sum + entry.distance * CARBON_EMISSION_FACTOR, 0);
  }, [logistics, currentYear]);

  const storage = storageQuery.data || { totalCapacity: 1000, currentStock: 0, availableSpace: 1000 };

  const totalDistanceTravelled = useMemo(() => {
    return logistics.reduce((sum: number, entry: LogisticsEntry) => sum + entry.distance, 0);
  }, [logistics]);

  const setNotificationsEnabledMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      await AsyncStorage.setItem('notificationsEnabled', JSON.stringify(enabled));
      return enabled;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notificationsEnabled'] });
    },
  });

  const clearAllDataMutation = useMutation({
    mutationFn: async () => {
      await AsyncStorage.removeItem('coffeeRequests');
      await AsyncStorage.removeItem('logistics');
      await AsyncStorage.removeItem('storage');
      await AsyncStorage.removeItem('pickupRequests');
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coffeeRequests'] });
      queryClient.invalidateQueries({ queryKey: ['logistics'] });
      queryClient.invalidateQueries({ queryKey: ['storage'] });
      queryClient.invalidateQueries({ queryKey: ['pickupRequests'] });
    },
  });

  return {
    coffeeRequests,
    logistics,
    storage,
    pickupRequests,
    addRequest: addRequestMutation.mutate,
    addLogistics: addLogisticsMutation.mutate,
    respondToRequest: respondToRequestMutation.mutate,
    respondToPickupRequest: respondToPickupRequestMutation.mutate,
    isAddingRequest: addRequestMutation.isPending,
    isAddingLogistics: addLogisticsMutation.isPending,
    isRespondingToRequest: respondToRequestMutation.isPending,
    isRespondingToPickupRequest: respondToPickupRequestMutation.isPending,
    isLoading: !isInitialized,
    currentMonthEmissions,
    totalEmissionsSaved,
    monthlyEmissionsData,
    annualEmissions,
    totalDistanceTravelled,
    clearAllData: clearAllDataMutation.mutate,
    isClearingData: clearAllDataMutation.isPending,
    notificationsEnabled: notificationsQuery.data ?? true,
    setNotificationsEnabled: setNotificationsEnabledMutation.mutate,
  };
});
