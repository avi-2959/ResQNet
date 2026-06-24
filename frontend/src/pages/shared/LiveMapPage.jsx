import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import useUserLocation from "../../hooks/useUserLocation";
import { formatDate, formatTime, humanizeLabel, liveMapFilters } from "../../lib/emergency";
import { getDistanceKm } from "../../lib/location";
import { getSocket } from "../../lib/socket";

const LiveMapPage = () => {
  const { user, token } = useAuth();
  const liveLocation = useUserLocation(true);
  const lastLocationRef = useRef(null);
  const [dangerZones, setDangerZones] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [sosRequests, setSosRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all current events");

  useEffect(() => {
    const loadMap = async () => {
      try {
        const [zoneResponse, shelterResponse, sosResponse, userResponse] = await Promise.all([
          api.get("/danger-zones"),
          api.get("/shelters"),
          api.get("/sos"),
          api.get("/users")
        ]);

        setDangerZones(Array.isArray(zoneResponse.data) ? zoneResponse.data : []);
        setShelters(Array.isArray(shelterResponse.data) ? shelterResponse.data : []);
        setSosRequests(Array.isArray(sosResponse.data) ? sosResponse.data : []);
        setUsers(Array.isArray(userResponse.data) ? userResponse.data : []);
      } catch (_error) {}
    };

    loadMap();
  }, []);

  useEffect(() => {
    if (!liveLocation) {
      return;
    }

    const nextKey = `${liveLocation.lat.toFixed(4)}:${liveLocation.lng.toFixed(4)}`;

    if (lastLocationRef.current === nextKey) {
      return;
    }

    lastLocationRef.current = nextKey;
    api.patch("/users/me", { location: liveLocation }).catch(() => {});

    const socket = getSocket(token);
    socket.emit("location:update", { location: liveLocation });
  }, [liveLocation, token]);

  useEffect(() => {
    const socket = getSocket(token);

    const syncRequest = (payload) => {
      setSosRequests((current) => {
        const exists = current.some((item) => item._id === payload._id);
        if (!exists) {
          return [payload, ...current];
        }
        return current.map((item) => (item._id === payload._id ? payload : item));
      });
    };

    const syncLocation = (payload) => {
      setUsers((current) =>
        current.map((entry) =>
          entry._id === payload.userId
            ? {
                ...entry,
                location: payload.location,
                availability: typeof payload.availability === "boolean" ? payload.availability : entry.availability
              }
            : entry
        )
      );
    };

    socket.on("sos:new", syncRequest);
    socket.on("sos:updated", syncRequest);
    socket.on("user:location", syncLocation);
    socket.on("volunteer:availability", (payload) => {
      setUsers((current) =>
        current.map((entry) =>
          entry._id === payload.userId ? { ...entry, availability: payload.availability } : entry
        )
      );
    });

    return () => {
      socket.off("sos:new", syncRequest);
      socket.off("sos:updated", syncRequest);
      socket.off("user:location", syncLocation);
      socket.off("volunteer:availability");
    };
  }, [token]);

  const volunteers = useMemo(
    () => users.filter((entry) => entry.role === "volunteer" && entry.location),
    [users]
  );
  const citizens = useMemo(
    () => users.filter((entry) => entry.role === "citizen" && entry.location),
    [users]
  );
  const sourceLocation = liveLocation || user?.location;
  const localRadiusKm = 40;

  const localSOS = useMemo(
    () =>
      !sourceLocation
        ? sosRequests
        : sosRequests.filter((request) => {
            const distance = getDistanceKm(sourceLocation, request.location);
            return distance === null || distance <= localRadiusKm;
          }),
    [sosRequests, sourceLocation]
  );

  const localVolunteers = useMemo(
    () =>
      !sourceLocation
        ? volunteers
        : volunteers.filter((volunteer) => {
            const distance = getDistanceKm(sourceLocation, volunteer.location);
            return distance === null || distance <= localRadiusKm;
          }),
    [sourceLocation, volunteers]
  );

  const localCitizens = useMemo(
    () =>
      !sourceLocation
        ? citizens
        : citizens.filter((citizen) => {
            const distance = getDistanceKm(sourceLocation, citizen.location);
            return distance === null || distance <= localRadiusKm;
          }),
    [citizens, sourceLocation]
  );

  const localShelters = useMemo(
    () =>
      !sourceLocation
        ? shelters
        : shelters.filter((shelter) => {
            const distance = getDistanceKm(sourceLocation, shelter.location);
            return distance === null || distance <= localRadiusKm;
          }),
    [shelters, sourceLocation]
  );

  const filteredZones = useMemo(() => {
    const nearbyZones = !sourceLocation
      ? dangerZones
      : dangerZones.filter((zone) => {
          const distance = getDistanceKm(sourceLocation, zone.location);
          return distance === null || distance <= localRadiusKm;
        });

    if (["fire", "earthquake", "flood", "cyclone", "medical", "drought"].includes(activeFilter)) {
      return nearbyZones.filter((zone) => zone.type === activeFilter);
    }

    return activeFilter === "shelters" ? [] : nearbyZones;
  }, [activeFilter, dangerZones, sourceLocation]);

  const filteredShelters = useMemo(() => {
    if (["shelters", "all current events", "heatmap"].includes(activeFilter)) {
      return localShelters;
    }

    return [];
  }, [activeFilter, localShelters]);

  const filteredSos = useMemo(() => {
    if (activeFilter === "critical sos") {
      return localSOS.filter((request) => request.priority === "critical");
    }

    if (["fire", "earthquake", "flood", "cyclone", "medical", "drought"].includes(activeFilter)) {
      return localSOS.filter((request) => request.emergencyType === activeFilter);
    }

    if (activeFilter === "shelters") {
      return [];
    }

    return localSOS;
  }, [activeFilter, localSOS]);

  const nearbyVolunteers = useMemo(() => {
    return localVolunteers
      .map((volunteer) => ({
        ...volunteer,
        distance: getDistanceKm(sourceLocation, volunteer.location)
      }))
      .sort((left, right) => (left.distance || Number.MAX_VALUE) - (right.distance || Number.MAX_VALUE))
      .slice(0, 4);
  }, [localVolunteers, sourceLocation]);

  const openShelters = localShelters.filter((shelter) => shelter.status === "open").length;
  const availableVolunteers = localVolunteers.filter((volunteer) => volunteer.availability).length;
  const criticalSOS = localSOS.filter((item) => item.priority === "critical").length;

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Shared live map"
        title="Live Map"
        subtitle="See active volunteers, citizens, shelters, danger zones, and the latest SOS requests in one live response map."
      />

      <div className="flex flex-wrap gap-3">
        {liveMapFilters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${
              activeFilter === filter ? "bg-primary text-white" : "bg-white/90 text-slate-600"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        <MapPanel
          dangerZones={filteredZones}
          shelters={filteredShelters}
          sosRequests={filteredSos}
          volunteers={localVolunteers}
          citizens={localCitizens}
          userLocation={sourceLocation}
          height="82vh"
          heatMode={activeFilter === "heatmap"}
        />

        <div className="space-y-4">
          <div className="panel p-6">
            <h3 className="font-display text-2xl font-bold text-ink">Latest SOS</h3>
            <div className="mt-4 space-y-3">
              {filteredSos.slice(0, 4).map((item) => (
                <div key={item._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold capitalize text-ink">{item.emergencyType}</p>
                    <StatusBadge tone={item.priority}>{humanizeLabel(item.priority)}</StatusBadge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{item.message}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
                    <span>{formatDate(item.createdAt)}</span>
                    <span>{formatTime(item.createdAt)}</span>
                  </div>
                </div>
              ))}
              {filteredSos.length === 0 ? <div className="text-slate-500">No SOS requests match the current filter.</div> : null}
            </div>
          </div>

          <div className="panel p-6">
            <h3 className="font-display text-2xl font-bold text-ink">Nearby Volunteers</h3>
            <div className="mt-4 space-y-3">
              {nearbyVolunteers.map((volunteer) => (
                <div key={volunteer._id} className="rounded-2xl border border-slate-200 px-4 py-4">
                  <p className="font-semibold text-ink">{volunteer.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {volunteer.availability ? "Available" : "Busy"}
                    {volunteer.distance ? ` • ${volunteer.distance.toFixed(1)} km away` : ""}
                  </p>
                </div>
              ))}
              {nearbyVolunteers.length === 0 ? <div className="text-slate-500">No nearby volunteer location data available.</div> : null}
            </div>
          </div>

          <div className="panel-dark p-6">
            <h3 className="font-display text-2xl font-bold text-white">Live Counts</h3>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.06] p-4">Available Volunteers: {availableVolunteers}</div>
              <div className="rounded-2xl bg-white/[0.06] p-4">Danger Zones: {filteredZones.length}</div>
              <div className="rounded-2xl bg-white/[0.06] p-4">Critical SOS: {criticalSOS}</div>
              <div className="rounded-2xl bg-white/[0.06] p-4">Open Shelter: {openShelters}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMapPage;
