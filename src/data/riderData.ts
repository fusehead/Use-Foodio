import {
  RiderProfile,
  RiderDelivery,
  RiderEarningRecord,
  RiderNotification,
} from '../types';

export const initialRiderProfile: RiderProfile = {
  id: '',
  name: 'Delivery Partner',
  phone: '+880 1700-000000',
  email: 'rider@foodio.com.bd',
  avatar: '', // set by the rider (own photo); never a stock image
  address: 'Dhaka',
  area: 'Dhaka',
  vehicleType: 'motorcycle',
  vehicleModel: '',
  vehicleNumber: '',
  drivingLicenseNumber: '',
  serviceArea: ['Dhaka'],
  rating: 0,
  ratingCount: 0,
  completedDeliveries: 0,
  joinedDate: 'Launch',
  status: 'offline',
  emergencyContact: {
    name: 'Emergency Contact',
    relationship: 'Family',
    phone: '+880 1700-000000',
  },
  documents: {
    nidStatus: 'pending',
    drivingLicenseStatus: 'pending',
    vehicleRegistrationStatus: 'pending',
  },
};

export const initialDeliveryRequests: RiderDelivery[] = [];
export const initialActiveDelivery: RiderDelivery | null = null;
export const initialDeliveryHistory: RiderDelivery[] = [];
export const initialRiderEarningHistory: RiderEarningRecord[] = [];
export const initialRiderNotifications: RiderNotification[] = [];

export const initial7DaysRiderAnalytics = [
  { day: 'Mon', trips: 0, earnings: 0, hoursOnline: 0 },
  { day: 'Tue', trips: 0, earnings: 0, hoursOnline: 0 },
  { day: 'Wed', trips: 0, earnings: 0, hoursOnline: 0 },
  { day: 'Thu', trips: 0, earnings: 0, hoursOnline: 0 },
  { day: 'Fri', trips: 0, earnings: 0, hoursOnline: 0 },
  { day: 'Sat', trips: 0, earnings: 0, hoursOnline: 0 },
  { day: 'Sun', trips: 0, earnings: 0, hoursOnline: 0 },
];
