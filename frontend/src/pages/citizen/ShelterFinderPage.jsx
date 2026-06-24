import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { getDistanceKm } from "../../lib/location";

const ShelterFinderPage = () => {
  const { user } = useAuth();
  const [shelters, setShelters] = useState([]);
  const [revealedPhones, setRevealedPhones] = useState({});

  useEffect(() => {
    const loadShelters = async () => {
      try {
        const { data } = await api.get("/shelters");
        setShelters(Array.isArray(data) ? data : []);
      } catch (_error) {}
    };

    loadShelters();
  }, []);

  const availableShelters = useMemo(
    () =>
      shelters
        .filter((shelter) => shelter.status === "open")
        .map((shelter) => ({
          ...shelter,
          distance: getDistanceKm(user.location, shelter.location)
        }))
        .sort((left, right) => (left.distance || Number.MAX_VALUE) - (right.distance || Number.MAX_VALUE))
        .slice(0, 3),
    [shelters, user.location]
  );

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Shelter finder"
        title="Shelter Finder"
        subtitle="See all shelters on the map and compare the three closest available options by distance, beds, food support, and contact number."
      />
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <MapPanel shelters={shelters} userLocation={user.location} height="560px" />
        <div className="space-y-4">
          {availableShelters.map((shelter) => (
            <div key={shelter._id} className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">{shelter.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{shelter.location.address}</p>
                </div>
                <StatusBadge tone={shelter.status}>{shelter.status}</StatusBadge>
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>{shelter.distance?.toFixed(1)} km away</p>
                <p>Beds left: {shelter.bedsAvailable}</p>
                <p>{shelter.foodAvailable ? "Food available" : "Food limited"}</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setRevealedPhones((current) => ({
                      ...current,
                      [shelter._id]: !current[shelter._id]
                    }))
                  }
                >
                  Call shelter
                </button>
                {revealedPhones[shelter._id] ? (
                  <span className="rounded-full bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700">
                    {shelter.phone || "Phone not available"}
                  </span>
                ) : null}
              </div>
            </div>
          ))}
          {!availableShelters.length ? <div className="panel p-6 text-slate-500">No open shelters are available nearby.</div> : null}
        </div>
      </div>
    </div>
  );
};

export default ShelterFinderPage;
