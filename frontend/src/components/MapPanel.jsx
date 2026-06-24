import { useEffect, useMemo } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { divIcon, latLngBounds } from "leaflet";
import {
  ExclamationTriangleIcon,
  FireIcon,
  GlobeAltIcon,
  HeartIcon,
  HomeIcon,
  UserCircleIcon,
  UserGroupIcon,
  WrenchScrewdriverIcon
} from "@heroicons/react/24/solid";

const fallbackCenter = [25.5941, 85.1376];

const iconPalette = {
  fire: "bg-red-500 text-white",
  flood: "bg-sky-500 text-white",
  earthquake: "bg-amber-600 text-white",
  cyclone: "bg-indigo-500 text-white",
  drought: "bg-yellow-500 text-slate-900",
  medical: "bg-emerald-500 text-white",
  other: "bg-slate-700 text-white",
  shelter: "bg-white text-primary border border-primary/20",
  citizen: "bg-slate-900 text-white",
  volunteer: "bg-emerald-600 text-white",
  user: "bg-primary text-white"
};

const incidentIcons = {
  fire: FireIcon,
  flood: GlobeAltIcon,
  earthquake: WrenchScrewdriverIcon,
  cyclone: GlobeAltIcon,
  drought: GlobeAltIcon,
  medical: HeartIcon,
  other: ExclamationTriangleIcon,
  shelter: HomeIcon,
  citizen: UserCircleIcon,
  volunteer: UserGroupIcon,
  user: UserCircleIcon
};

const makeMapIcon = (type, highlighted = false) => {
  const Icon = incidentIcons[type] || ExclamationTriangleIcon;
  const palette = iconPalette[type] || iconPalette.other;
  const svg = renderToStaticMarkup(<Icon className="h-4 w-4" />);

  return divIcon({
    className: "",
    html: `<div class="map-marker ${palette} ${highlighted ? "ring-4 ring-emergency/30 scale-110" : ""}">${svg}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -14]
  });
};

const MapViewport = ({ points = [] }) => {
  const map = useMap();

  useEffect(() => {
    if (!points.length) {
      return;
    }

    if (points.length === 1) {
      map.setView(points[0], 12);
      return;
    }

    map.fitBounds(latLngBounds(points), { padding: [30, 30] });
  }, [map, points]);

  return null;
};

const getRequestLocation = (request) => request?.location || request;

const MapPanel = ({
  dangerZones = [],
  shelters = [],
  sosRequests = [],
  volunteers = [],
  citizens = [],
  userLocation,
  height = "420px",
  heatMode = false,
  routeTarget = null,
  selectedSosId = null,
  onSosSelect
}) => {
  const hasUserLocation = typeof userLocation?.lat === "number" && typeof userLocation?.lng === "number";
  const center = hasUserLocation ? [userLocation.lat, userLocation.lng] : fallbackCenter;

  const viewportPoints = useMemo(() => {
    const points = [];

    if (hasUserLocation) {
      points.push([userLocation.lat, userLocation.lng]);
    }

    const activeRoute = getRequestLocation(routeTarget);
    if (typeof activeRoute?.lat === "number" && typeof activeRoute?.lng === "number") {
      points.push([activeRoute.lat, activeRoute.lng]);
    }

    sosRequests.slice(0, 8).forEach((request) => {
      if (typeof request.location?.lat === "number" && typeof request.location?.lng === "number") {
        points.push([request.location.lat, request.location.lng]);
      }
    });

    shelters.slice(0, 8).forEach((shelter) => {
      if (typeof shelter.location?.lat === "number" && typeof shelter.location?.lng === "number") {
        points.push([shelter.location.lat, shelter.location.lng]);
      }
    });

    return points;
  }, [hasUserLocation, routeTarget, shelters, sosRequests, userLocation]);

  const routePoints = useMemo(() => {
    const target = getRequestLocation(routeTarget);

    if (!hasUserLocation || typeof target?.lat !== "number" || typeof target?.lng !== "number") {
      return [];
    }

    return [
      [userLocation.lat, userLocation.lng],
      [target.lat, target.lng]
    ];
  }, [hasUserLocation, routeTarget, userLocation]);

  return (
    <div className="panel overflow-hidden p-3" style={{ height }}>
      <MapContainer center={center} zoom={12} scrollWheelZoom className="z-0">
        <MapViewport points={viewportPoints} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {dangerZones.map((zone) => (
          <Circle
            key={zone._id}
            center={[zone.location.lat, zone.location.lng]}
            radius={(zone.radiusKm || 1) * 1000}
            pathOptions={{ color: "#dc2626", fillColor: "#dc2626", fillOpacity: heatMode ? 0.35 : 0.1 }}
          >
            <Popup>
              <strong>{zone.type}</strong>
              <div>Severity: {zone.severity}</div>
              <div>{zone.description || zone.location.label}</div>
            </Popup>
          </Circle>
        ))}

        {dangerZones.map((zone) => (
          <Marker
            key={`${zone._id}-marker`}
            position={[zone.location.lat, zone.location.lng]}
            icon={makeMapIcon(zone.type)}
          >
            <Popup>
              <strong>{zone.type}</strong>
              <div>{zone.location.label || zone.description}</div>
              <div>Radius: {zone.radiusKm} km</div>
            </Popup>
          </Marker>
        ))}

        {shelters.map((shelter) => (
          <Marker
            key={shelter._id}
            position={[shelter.location.lat, shelter.location.lng]}
            icon={makeMapIcon("shelter")}
          >
            <Popup>
              <strong>{shelter.name}</strong>
              <div>Beds left: {shelter.bedsAvailable}</div>
              <div>{shelter.foodAvailable ? "Food available" : "Food limited"}</div>
            </Popup>
          </Marker>
        ))}

        {sosRequests.map((request) => (
          <Marker
            key={request._id}
            position={[request.location.lat, request.location.lng]}
            icon={makeMapIcon(request.emergencyType, request._id === selectedSosId)}
            eventHandlers={onSosSelect ? { click: () => onSosSelect(request) } : undefined}
          >
            <Popup>
              <strong>{request.citizen?.name || "Citizen"}</strong>
              <div className="capitalize">{request.emergencyType}</div>
              <div>{request.message}</div>
              <div>Status: {request.status}</div>
            </Popup>
          </Marker>
        ))}

        {citizens.map((citizen) => {
          const lat = citizen.location?.lat;
          const lng = citizen.location?.lng;
          if (typeof lat !== "number" || typeof lng !== "number") {
            return null;
          }

          return (
            <Marker key={citizen._id} position={[lat, lng]} icon={makeMapIcon("citizen")}>
              <Popup>
                <strong>{citizen.name}</strong>
                <div>Citizen</div>
              </Popup>
            </Marker>
          );
        })}

        {volunteers.map((volunteer) => {
          const lat = volunteer.location?.lat;
          const lng = volunteer.location?.lng;
          if (typeof lat !== "number" || typeof lng !== "number") {
            return null;
          }

          return (
            <Marker key={volunteer._id || volunteer.userId} position={[lat, lng]} icon={makeMapIcon("volunteer")}>
              <Popup>
                <strong>{volunteer.name || "Volunteer"}</strong>
                <div>{volunteer.availability ? "Available" : "Busy"}</div>
              </Popup>
            </Marker>
          );
        })}

        {routePoints.length ? (
          <Polyline positions={routePoints} pathOptions={{ color: "#0f4c81", weight: 4, dashArray: "8 10" }} />
        ) : null}

        {hasUserLocation ? (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={makeMapIcon("user")}>
            <Popup>Your location</Popup>
          </Marker>
        ) : null}
      </MapContainer>
    </div>
  );
};

export default MapPanel;
