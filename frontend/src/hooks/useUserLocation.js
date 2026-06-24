import { useEffect, useState } from "react";

const useUserLocation = (enabled = true) => {
  const [location, setLocation] = useState(null);

  useEffect(() => {
    if (!enabled || !navigator.geolocation) {
      return undefined;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      () => {},
      {
        enableHighAccuracy: true
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [enabled]);

  return location;
};

export default useUserLocation;

