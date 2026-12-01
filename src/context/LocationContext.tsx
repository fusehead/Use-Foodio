import React, { createContext, useContext, useState } from 'react';
import { ALL_BANGLADESH, LAUNCH_DISTRICTS, districtOf } from '../data/bangladeshLocations';
import { getCurrentPosition, LatLng } from '../services/nearby';
import { reverseGeocodeBariKoi } from '../services/barikoiService';

const DEFAULT_LOCATION = ALL_BANGLADESH;

/** Only the launch cities (Narsingdi, Chattogram, Cox's Bazar, Sylhet). See LAUNCH_CITIES. */
export const BD_LOCATIONS: string[] = [...LAUNCH_DISTRICTS];

interface LocationContextType {
  selectedLocation: string;
  setSelectedLocation: (location: string) => void;
  availableLocations: readonly string[];
  /** "Near me": the customer's current position (null when off). */
  userCoords: LatLng | null;
  nearMeLoading: boolean;
  nearMeError: string;
  /** True when "Near me" found the customer outside every launch city. */
  outOfCoverage: boolean;
  /** Ask for the device location, detect the district with Barikoi and switch Near me on. */
  enableNearMe: () => Promise<void>;
  disableNearMe: () => void;
}

const NEAR_ME_KEY = 'foodio_near_me';

function readNearMe(): LatLng | null {
  try {
    const raw = sessionStorage.getItem(NEAR_ME_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return typeof p?.lat === 'number' && typeof p?.lng === 'number' ? { lat: p.lat, lng: p.lng } : null;
  } catch {
    return null;
  }
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedLocation, setSelectedLocationState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('foodio_location');
      return saved && (BD_LOCATIONS.includes(saved) || saved === ALL_BANGLADESH) ? saved : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const setSelectedLocation = (loc: string) => {
    setSelectedLocationState(loc);
    try {
      localStorage.setItem('foodio_location', loc);
    } catch {
      // storage unavailable
    }
  };

  const [userCoords, setUserCoords] = useState<LatLng | null>(readNearMe);
  const [nearMeLoading, setNearMeLoading] = useState(false);
  const [nearMeError, setNearMeError] = useState('');
  const [outOfCoverage, setOutOfCoverage] = useState(false);

  const enableNearMe = async () => {
    setNearMeLoading(true);
    setNearMeError('');
    setOutOfCoverage(false);
    try {
      const pos = await getCurrentPosition();
      setUserCoords(pos);
      try {
        sessionStorage.setItem(NEAR_ME_KEY, JSON.stringify(pos));
      } catch {
        // storage unavailable
      }
      // Barikoi tells us which district the customer is in, so the location picker matches.
      const place = await reverseGeocodeBariKoi(pos.lat, pos.lng);
      const district = districtOf(place.district || place.city);
      if (district && BD_LOCATIONS.includes(district)) setSelectedLocation(district);
      else setOutOfCoverage(true); // customer is not in a launch city yet
    } catch (err) {
      setNearMeError(err instanceof Error ? err.message : 'Could not get your location.');
    } finally {
      setNearMeLoading(false);
    }
  };

  const disableNearMe = () => {
    setUserCoords(null);
    setNearMeError('');
    setOutOfCoverage(false);
    try {
      sessionStorage.removeItem(NEAR_ME_KEY);
    } catch {
      // storage unavailable
    }
  };

  return (
    <LocationContext.Provider
      value={{
        selectedLocation,
        setSelectedLocation,
        availableLocations: BD_LOCATIONS,
        userCoords,
        nearMeLoading,
        nearMeError,
        outOfCoverage,
        enableNearMe,
        disableNearMe,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};
