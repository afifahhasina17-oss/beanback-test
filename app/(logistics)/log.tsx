import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ImageBackground,
  Modal,
  Pressable,
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Truck, Plus, ChevronDown, Camera, MapPin, Navigation, AlertCircle } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { theme } from '@/constants/theme';
import { LogisticsPickupRequest, LogisticsEntry } from '@/types';
import { generateObject } from '@rork-ai/toolkit-sdk';
import { z } from 'zod';

interface LocationCoords {
  latitude: number;
  longitude: number;
}

const HOTEL_ADDRESSES: { [key: string]: LocationCoords } = {
  'Mandarin Oriental Hotel': { latitude: 1.2903, longitude: 103.8577 },
  'Marina Bay Sands Hotel': { latitude: 1.2838, longitude: 103.8607 },
};

const WAREHOUSE_ADDRESSES: { [key: string]: LocationCoords } = {
  'Gernise Warehouse TUAS': { latitude: 1.3236, longitude: 103.6459 },
  'Gernise Warehouse Woodlands': { latitude: 1.4544, longitude: 103.7953 },
  'Malaysia Warehouse': { latitude: 5.3975, longitude: 100.3528 },
};

function calculateDistance(coord1: LocationCoords, coord2: LocationCoords): number {
  const R = 6371;
  const dLat = (coord2.latitude - coord1.latitude) * Math.PI / 180;
  const dLon = (coord2.longitude - coord1.longitude) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(coord1.latitude * Math.PI / 180) * Math.cos(coord2.latitude * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 100) / 100;
}

export default function LogisticsLog() {
  const { addLogistics, isAddingLogistics, pickupRequests, logistics } = useApp();
  const { displayName } = useAuth();
  const { t, getHotelNameTranslated } = useLanguage();
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [proofOfDelivery, setProofOfDelivery] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState<boolean>(false);
  const [cameraRef, setCameraRef] = useState<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [currentLocation, setCurrentLocation] = useState<LocationCoords | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState<boolean>(true);
  const [calculatedDistance, setCalculatedDistance] = useState<number | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<LocationCoords[]>([]);
  const [destinationCoords, setDestinationCoords] = useState<LocationCoords | null>(null);
  const [locationName, setLocationName] = useState<string>('');
  const [isValidatingSignature, setIsValidatingSignature] = useState<boolean>(false);
  const [signatureValidation, setSignatureValidation] = useState<{ isValid: boolean; message: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setIsLoadingLocation(true);
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Location permission is required to calculate distances');
          setIsLoadingLocation(false);
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        
        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };
        setCurrentLocation(coords);
        
        try {
          const [address] = await Location.reverseGeocodeAsync(coords);
          const name = [
            address.street,
            address.city || address.district,
            address.region,
            address.country,
          ]
            .filter(Boolean)
            .join(', ');
          setLocationName(name || 'Location unavailable');
        } catch (error) {
          console.error('Error getting location name:', error);
          setLocationName('Location name unavailable');
        }
        
        setIsLoadingLocation(false);
      } catch (error) {
        console.error('Error getting location:', error);
        Alert.alert('Location Error', 'Unable to get your current location');
        setIsLoadingLocation(false);
      }
    })();
  }, []);

  const acceptedPickupRequests = useMemo(() => {
    return pickupRequests.filter(
      (r: LogisticsPickupRequest) => r.status === 'accepted' && r.assignedToLogistics === displayName
    );
  }, [pickupRequests, displayName]);

  const currentActiveRequest = useMemo(() => {
    return acceptedPickupRequests.find(
      (r: LogisticsPickupRequest) => !r.proofOfDelivery
    );
  }, [acceptedPickupRequests]);

  useEffect(() => {
    if (!selectedStatus || !currentLocation) {
      setCalculatedDistance(null);
      setDestinationCoords(null);
      return;
    }

    let destination: LocationCoords | null = null;
    let startLocation: LocationCoords = currentLocation;

    if (selectedStatus.startsWith(t.logistics.onTheWayToPickupFrom)) {
      const translatedHotelName = selectedStatus.replace(t.logistics.onTheWayToPickupFrom, '').trim();
      
      let englishHotelName = translatedHotelName;
      if (translatedHotelName === '文華東方酒店') {
        englishHotelName = 'Mandarin Oriental Hotel';
      } else if (translatedHotelName === '滨海湾金沙') {
        englishHotelName = 'Marina Bay Sands Hotel';
      }
      
      destination = HOTEL_ADDRESSES[englishHotelName] || null;
      console.log('Looking for hotel:', translatedHotelName, '→', englishHotelName, 'Found:', destination);
    } else if (selectedStatus === t.logistics.onTheWayToTUAS) {
      destination = WAREHOUSE_ADDRESSES['Gernise Warehouse TUAS'];
    } else if (selectedStatus === t.logistics.onTheWayToWoodlands) {
      destination = WAREHOUSE_ADDRESSES['Gernise Warehouse Woodlands'];
    } else if (selectedStatus === t.logistics.onTheWayToMalaysia) {
      destination = WAREHOUSE_ADDRESSES['Malaysia Warehouse'];
    }

    if (currentActiveRequest && destination) {
      const previousEntries = logistics.filter(
        (entry: LogisticsEntry) => entry.relatedPickupRequestId === currentActiveRequest.id
      ).sort((a: LogisticsEntry, b: LogisticsEntry) => new Date(a.date).getTime() - new Date(b.date).getTime());

      if (previousEntries.length > 0) {
        const lastEntry = previousEntries[previousEntries.length - 1];
        if (lastEntry.destinationCoords) {
          startLocation = lastEntry.destinationCoords;
          console.log('Using previous destination as start:', startLocation);
        }
      } else {
        console.log('First entry - using current location');
      }

      const distance = calculateDistance(startLocation, destination);
      setCalculatedDistance(distance);
      setDestinationCoords(destination);
      setRouteCoordinates([startLocation, destination]);
      console.log('Distance calculated:', distance, 'km from', startLocation, 'to', destination);
    } else if (!destination) {
      setCalculatedDistance(null);
      setDestinationCoords(null);
      setRouteCoordinates([]);
      console.log('No destination found for status:', selectedStatus);
    }
  }, [selectedStatus, currentLocation, currentActiveRequest, logistics, t.logistics]);

  const statusOptions = useMemo(() => {
    const options: string[] = [];
    
    if (currentActiveRequest) {
      const hotelName = getHotelNameTranslated(currentActiveRequest.hotelName);
      options.push(`${t.logistics.onTheWayToPickupFrom} ${hotelName}`);
    }
    
    options.push(t.logistics.onTheWayToTUAS);
    options.push(t.logistics.onTheWayToWoodlands);
    options.push(t.logistics.onTheWayToMalaysia);
    options.push(t.logistics.deliveryCompleted);
    
    return options;
  }, [currentActiveRequest, t, getHotelNameTranslated]);

  const handleTakePhoto = async () => {
    if (!permission) {
      Alert.alert('Permission Required', 'Camera permission is required to take a photo');
      return;
    }

    if (!permission.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Denied', 'Camera permission is required to take a photo');
        return;
      }
    }

    setShowCamera(true);
  };

  const validateSignature = async (imageBase64: string): Promise<{ isValid: boolean; message: string }> => {
    try {
      const signatureSchema = z.object({
        hasSignature: z.boolean().describe('Whether a hand-signed signature is present in the image'),
        confidence: z.string().describe('Confidence level: high, medium, or low'),
        description: z.string().describe('Brief description of what was found'),
      });

      const result = await generateObject({
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analyze this image and determine if it contains a hand-signed signature. A valid signature is any hand-written mark, scribble, or name that appears to be signed by hand (not typed or printed). Return true if you can see any hand-signed signature, even if it\'s messy or unclear. Return false only if there is absolutely no hand-signed signature visible.',
              },
              {
                type: 'image',
                image: imageBase64,
              },
            ],
          },
        ],
        schema: signatureSchema,
      });

      console.log('Signature validation result:', result);

      if (result.hasSignature) {
        return {
          isValid: true,
          message: `Valid signature detected (${result.confidence} confidence)`,
        };
      } else {
        return {
          isValid: false,
          message: 'No hand-signed signature detected. Please ensure the document is properly signed.',
        };
      }
    } catch (error) {
      console.error('Signature validation error:', error);
      return {
        isValid: false,
        message: 'Unable to validate signature. Please try again.',
      };
    }
  };

  const capturePhoto = async () => {
    if (cameraRef) {
      try {
        const photo = await cameraRef.takePictureAsync({ base64: true });
        if (photo?.base64) {
          const imageData = `data:image/jpeg;base64,${photo.base64}`;
          setProofOfDelivery(imageData);
          setShowCamera(false);
          
          setIsValidatingSignature(true);
          setSignatureValidation(null);
          
          const validation = await validateSignature(photo.base64);
          setSignatureValidation(validation);
          setIsValidatingSignature(false);
          
          if (validation.isValid) {
            Alert.alert('Success', validation.message);
          } else {
            Alert.alert(
              'Invalid Proof of Delivery',
              validation.message,
              [
                {
                  text: 'Retake Photo',
                  onPress: () => {
                    setProofOfDelivery(null);
                    setSignatureValidation(null);
                  },
                },
                {
                  text: 'Keep Anyway',
                  style: 'cancel',
                },
              ]
            );
          }
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to capture photo');
        console.error('Camera error:', error);
      }
    }
  };

  const handleSubmit = () => {
    if (!selectedStatus) {
      Alert.alert('Invalid Input', 'Please select a delivery status');
      return;
    }

    if (!currentLocation) {
      Alert.alert('Location Required', 'Unable to determine your current location');
      return;
    }

    if (calculatedDistance === null && selectedStatus !== t.logistics.deliveryCompleted) {
      Alert.alert('Distance Error', 'Unable to calculate distance for the selected destination');
      return;
    }

    if (selectedStatus === t.logistics.deliveryCompleted && !proofOfDelivery) {
      Alert.alert('Proof Required', 'Please take a photo as proof of delivery');
      return;
    }

    if (selectedStatus === t.logistics.deliveryCompleted && signatureValidation && !signatureValidation.isValid) {
      Alert.alert(
        'Invalid Signature',
        'The proof of delivery does not contain a valid hand-signed signature. Please retake the photo with a proper signature.',
        [
          { text: 'OK' },
        ]
      );
      return;
    }

    if (!currentActiveRequest) {
      Alert.alert('No Active Request', 'You need to accept a pickup request first');
      return;
    }

    addLogistics({
      distance: calculatedDistance || 0,
      description: selectedStatus,
      hotelName: currentActiveRequest.hotelName,
      relatedPickupRequestId: currentActiveRequest.id,
      loggedBy: displayName || 'Logistics',
      proofOfDelivery: selectedStatus === t.logistics.deliveryCompleted ? proofOfDelivery || undefined : undefined,
      locationCoords: currentLocation,
      locationName: locationName,
      destinationCoords: destinationCoords || undefined,
    });

    Alert.alert('Success', 'Delivery logged successfully');
    setSelectedStatus('');
    setProofOfDelivery(null);
    setCalculatedDistance(null);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: t.logistics.logDelivery,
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
          <SafeAreaView style={styles.safeArea} edges={[]}>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.header}>
                <View style={styles.headerIcon}>
                  <Truck size={28} color={theme.colors.primary} />
                </View>
                <Text style={styles.title}>{t.logistics.logDelivery}</Text>
                <Text style={styles.subtitle}>{t.logistics.recordDeliveryDetails}</Text>
              </View>

              <View style={styles.card}>
                {isLoadingLocation ? (
                  <View style={styles.locationLoading}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Text style={styles.locationLoadingText}>{t.logistics.gettingLocation}</Text>
                  </View>
                ) : currentLocation ? (
                  <>
                    <View style={styles.locationInfo}>
                      <View style={styles.locationHeader}>
                        <MapPin size={20} color={theme.colors.success} />
                        <Text style={styles.locationTitle}>{t.logistics.currentLocation}</Text>
                      </View>
                      <Text style={styles.locationName}>
                        {locationName || t.logistics.gettingLocation}
                      </Text>
                      <Text style={styles.locationCoords}>
                        Lat: {currentLocation.latitude.toFixed(6)}, Lng: {currentLocation.longitude.toFixed(6)}
                      </Text>
                    </View>

                    {selectedStatus && destinationCoords && (
                      <View style={styles.mapContainer}>
                        <MapView
                          style={styles.map}
                          provider={PROVIDER_GOOGLE}
                          initialRegion={{
                            latitude: currentLocation.latitude,
                            longitude: currentLocation.longitude,
                            latitudeDelta: Math.abs(currentLocation.latitude - destinationCoords.latitude) * 2.5 || 0.1,
                            longitudeDelta: Math.abs(currentLocation.longitude - destinationCoords.longitude) * 2.5 || 0.1,
                          }}
                        >
                          <Marker
                            coordinate={currentLocation}
                            title="Lorry Location"
                            description="Current position"
                            pinColor="red"
                          />
                          {destinationCoords && (
                            <Marker
                              coordinate={destinationCoords}
                              title="Destination"
                              description={selectedStatus}
                              pinColor="blue"
                            />
                          )}
                          {routeCoordinates.length > 1 && (
                            <Polyline
                              coordinates={routeCoordinates}
                              strokeColor={theme.colors.primary}
                              strokeWidth={3}
                            />
                          )}
                        </MapView>
                      </View>
                    )}
                  </>
                ) : (
                  <View style={styles.locationError}>
                    <Navigation size={20} color={theme.colors.error} />
                    <Text style={styles.locationErrorText}>Unable to get location</Text>
                  </View>
                )}

                {calculatedDistance !== null && (
                  <View style={styles.distanceInfo}>
                    <Text style={styles.distanceLabel}>{t.logistics.calculatedDistance}</Text>
                    <View style={styles.distanceValue}>
                      <Navigation size={24} color={theme.colors.primary} />
                      <Text style={styles.distanceText}>{calculatedDistance} km</Text>
                    </View>
                  </View>
                )}

                <View style={styles.formGroup}>
                  <Text style={styles.label}>{t.logistics.deliveryStatusUpdate}</Text>
                  <TouchableOpacity
                    style={styles.dropdown}
                    onPress={() => setShowDropdown(true)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        !selectedStatus && styles.dropdownPlaceholder,
                      ]}
                    >
                      {selectedStatus || t.logistics.selectDeliveryStatus}
                    </Text>
                    <ChevronDown size={20} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <Modal
                  visible={showDropdown}
                  transparent={true}
                  animationType="fade"
                  onRequestClose={() => setShowDropdown(false)}
                >
                  <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowDropdown(false)}
                  >
                    <View style={styles.modalContent}>
                      <Text style={styles.modalTitle}>{t.logistics.deliveryStatusUpdate}</Text>
                      <ScrollView style={styles.optionsList}>
                        {statusOptions.map((option, index) => (
                          <TouchableOpacity
                            key={index}
                            style={[
                              styles.optionItem,
                              selectedStatus === option && styles.optionItemSelected,
                            ]}
                            onPress={() => {
                              setSelectedStatus(option);
                              setShowDropdown(false);
                            }}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.optionText,
                                selectedStatus === option && styles.optionTextSelected,
                              ]}
                            >
                              {option}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                      <TouchableOpacity
                        style={styles.modalCloseButton}
                        onPress={() => setShowDropdown(false)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.modalCloseButtonText}>{t.common.cancel}</Text>
                      </TouchableOpacity>
                    </View>
                  </Pressable>
                </Modal>

                {selectedStatus === t.logistics.deliveryCompleted && (
                  <View style={styles.proofSection}>
                    <Text style={styles.label}>{t.logistics.proofOfDelivery}</Text>
                    <Text style={styles.proofDescription}>
                      {t.logistics.photoSignatureRequired}
                    </Text>
                    {proofOfDelivery ? (
                      <View style={styles.photoPreview}>
                        <Image source={{ uri: proofOfDelivery }} style={styles.previewImage} />
                        
                        {isValidatingSignature && (
                          <View style={styles.validationLoading}>
                            <ActivityIndicator size="small" color={theme.colors.primary} />
                            <Text style={styles.validationLoadingText}>{t.logistics.validatingSignature}</Text>
                          </View>
                        )}
                        
                        {!isValidatingSignature && signatureValidation && (
                          <View style={[
                            styles.validationResult,
                            signatureValidation.isValid ? styles.validationSuccess : styles.validationError
                          ]}>
                            <AlertCircle 
                              size={16} 
                              color={signatureValidation.isValid ? theme.colors.success : theme.colors.error} 
                            />
                            <Text style={[
                              styles.validationText,
                              signatureValidation.isValid ? styles.validationTextSuccess : styles.validationTextError
                            ]}>
                              {signatureValidation.message}
                            </Text>
                          </View>
                        )}
                        
                        <TouchableOpacity
                          style={styles.retakeButton}
                          onPress={() => {
                            setProofOfDelivery(null);
                            setSignatureValidation(null);
                            handleTakePhoto();
                          }}
                          activeOpacity={0.7}
                        >
                          <Camera size={16} color={theme.colors.card} />
                          <Text style={styles.retakeButtonText}>{t.logistics.retakePhoto}</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.cameraButton}
                        onPress={handleTakePhoto}
                        activeOpacity={0.7}
                      >
                        <Camera size={24} color={theme.colors.primary} />
                        <Text style={styles.cameraButtonText}>{t.logistics.takePhoto}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.submitButton, isAddingLogistics && styles.submitButtonDisabled]}
                  onPress={handleSubmit}
                  disabled={isAddingLogistics}
                  activeOpacity={0.8}
                >
                  <Plus size={20} color={theme.colors.card} />
                  <Text style={styles.submitButtonText}>
                    {isAddingLogistics ? t.logistics.logging : t.logistics.logDeliveryButton}
                  </Text>
                </TouchableOpacity>

                <View style={styles.infoBox}>
                  <Text style={styles.infoTitle}>{t.logistics.noteTitle}</Text>
                  <Text style={styles.infoText}>
                    {t.logistics.noteDistance}
                  </Text>
                  <Text style={styles.infoText}>
                    {t.logistics.noteCarbon}
                  </Text>
                  <Text style={styles.infoText}>
                    {t.logistics.noteVisibility}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </ImageBackground>

      <Modal
        visible={showCamera}
        transparent={false}
        animationType="slide"
        onRequestClose={() => setShowCamera(false)}
      >
        <View style={styles.cameraModal}>
          {Platform.OS !== 'web' ? (
            <CameraView
              style={styles.camera}
              facing="back"
              ref={(ref) => setCameraRef(ref)}
            >
              <View style={styles.cameraControls}>
                <TouchableOpacity
                  style={styles.cameraCancelButton}
                  onPress={() => setShowCamera(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cameraCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cameraCaptureButton}
                  onPress={capturePhoto}
                  activeOpacity={0.7}
                >
                  <View style={styles.captureButtonInner} />
                </TouchableOpacity>
                <View style={styles.cameraPlaceholder} />
              </View>
            </CameraView>
          ) : (
            <View style={styles.cameraUnavailable}>
              <Camera size={64} color={theme.colors.textSecondary} />
              <Text style={styles.cameraUnavailableText}>
                Camera not available on web. Please use a mobile device.
              </Text>
              <TouchableOpacity
                style={styles.cameraCancelButton}
                onPress={() => setShowCamera(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cameraCancelButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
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
    marginBottom: theme.spacing.xl,
  },
  headerIcon: {
    width: 64,
    height: 64,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: theme.fontSize.xxxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  formGroup: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  dropdown: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    flex: 1,
  },
  dropdownPlaceholder: {
    color: theme.colors.textTertiary,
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
    borderRadius: theme.borderRadius.lg,
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  modalTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  optionsList: {
    maxHeight: 400,
  },
  optionItem: {
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  optionItemSelected: {
    backgroundColor: theme.colors.surfaceLight,
  },
  optionText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
  },
  optionTextSelected: {
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.primary,
  },
  modalCloseButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    margin: theme.spacing.lg,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    marginBottom: theme.spacing.lg,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
    marginLeft: theme.spacing.sm,
  },
  infoBox: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.secondary,
  },
  infoTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  infoText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  proofSection: {
    marginBottom: theme.spacing.lg,
  },
  proofDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
    fontStyle: 'italic' as const,
  },
  validationLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  validationLoadingText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  validationResult: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  validationSuccess: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderWidth: 1,
    borderColor: theme.colors.success,
  },
  validationError: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  validationText: {
    fontSize: theme.fontSize.sm,
    flex: 1,
  },
  validationTextSuccess: {
    color: theme.colors.success,
    fontWeight: theme.fontWeight.medium,
  },
  validationTextError: {
    color: theme.colors.error,
    fontWeight: theme.fontWeight.medium,
  },
  cameraButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed' as const,
  },
  cameraButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.primary,
  },
  photoPreview: {
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
  },
  retakeButton: {
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  retakeButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.card,
  },
  cameraModal: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: theme.spacing.xl,
  },
  cameraCancelButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  cameraCancelButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  cameraCaptureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
  },
  cameraPlaceholder: {
    width: 80,
  },
  cameraUnavailable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  cameraUnavailableText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  locationLoading: {
    padding: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.lg,
  },
  locationLoadingText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
  locationInfo: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.success,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  locationTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  locationName: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    fontWeight: theme.fontWeight.medium,
  },
  locationCoords: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  locationError: {
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.error,
  },
  locationErrorText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.error,
    fontWeight: theme.fontWeight.medium,
  },
  distanceInfo: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  distanceLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  distanceValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  distanceText: {
    fontSize: theme.fontSize.xxxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.primary,
  },
  mapContainer: {
    height: 300,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
