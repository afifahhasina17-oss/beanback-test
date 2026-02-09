export interface CoffeeGroundsRequest {
  id: string;
  requester: string;
  mass: number;
  date: string;
  status: 'pending' | 'accepted' | 'partially-accepted' | 'rejected';
  assignedToHotel?: string;
  remainingMass?: number;
  excludeHotels?: string[];
  confirmedPickupDate?: string;
  confirmedPickupTimeSlot?: string;
  assignedLogisticsPartner?: string;
  isUrgent?: boolean;
  hotelResponse?: {
    respondedBy: string;
    acceptedMass: number;
    respondedAt: string;
  };
}

export interface LogisticsPickupRequest {
  id: string;
  hotelName: string;
  mass: number;
  date: string;
  status: 'pending' | 'accepted' | 'rejected';
  relatedRequestId: string;
  assignedToLogistics?: string;
  excludeLogistics?: string[];
  proofOfDelivery?: string;
  proposedPickupDates?: string[];
  proposedPickupTimeSlots?: { [date: string]: string };
  confirmedPickupDate?: string;
  confirmedPickupTimeSlot?: string;
  isUrgent?: boolean;
  logisticsResponse?: {
    respondedBy: string;
    respondedAt: string;
    selectedPickupDate?: string;
    selectedPickupTimeSlot?: string;
  };
}

export interface LogisticsEntry {
  id: string;
  distance: number;
  date: string;
  description: string;
  hotelName?: string;
  relatedPickupRequestId?: string;
  loggedBy?: string;
  locationCoords?: {
    latitude: number;
    longitude: number;
  };
  locationName?: string;
  destinationCoords?: {
    latitude: number;
    longitude: number;
  };
}

export interface MonthlyEmissions {
  month: string;
  emissions: number;
  year: number;
}

export interface StorageInfo {
  totalCapacity: number;
  currentStock: number;
  availableSpace: number;
}


