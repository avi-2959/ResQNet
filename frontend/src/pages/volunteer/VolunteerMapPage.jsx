import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { humanizeLabel } from "../../lib/emergency";
import { getDistanceKm } from "../../lib/location";
import { getSocket } from "../../lib/socket";
import useUserLocation from "../../hooks/useUserLocation";

const VolunteerMapPage = () => {
  const { user, token } = useAuth();
  const liveLocation = useUserLocation(true);
  const [missions, setMissions] = useState([]);
  const [selectedMissionId, setSelectedMissionId] = useState(null);

  useEffect(() => {
    const loadMap = async () => {
      try {
        const { data } = await api.get("/sos");
        setMissions(
          Array.isArray(data)
            ? data.filter(
                (item) =>
                  item.assignedVolunteer?._id === (user._id || user.id) &&
                  item.status !== "completed"
              )
            : []
        );
      } catch (_error) {}
    };

    loadMap();

    const socket = getSocket(token);
    const syncMission = (payload) => {
      if (payload.assignedVolunteer?._id !== (user._id || user.id)) {
        return;
      }

      setMissions((current) => {
        if (payload.status === "completed") {
          return current.filter((item) => item._id !== payload._id);
        }

        const exists = current.some((item) => item._id === payload._id);
        if (!exists) {
          return [payload, ...current];
        }

        return current.map((item) => (item._id === payload._id ? payload : item));
      });
    };

    socket.on("sos:updated", syncMission);

    return () => {
      socket.off("sos:updated", syncMission);
    };
  }, [token, user]);

  const selectedMission = useMemo(
    () => missions.find((mission) => mission._id === selectedMissionId) || missions[0] || null,
    [missions, selectedMissionId]
  );

  useEffect(() => {
    if (!missions.length) {
      setSelectedMissionId(null);
      return;
    }

    if (selectedMissionId && missions.some((mission) => mission._id === selectedMissionId)) {
      return;
    }

    setSelectedMissionId(missions[0]._id);
  }, [missions, selectedMissionId]);

  const routeDistance = useMemo(() => {
    if (!selectedMission) {
      return null;
    }

    return getDistanceKm(liveLocation || user.location, selectedMission.location);
  }, [liveLocation, selectedMission, user.location]);

  const hasArrived = routeDistance !== null && routeDistance <= 0.2;

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Volunteer map"
        title="Map"
        subtitle="Select any assigned citizen to see the live path from your position to the rescue location. When the mission completes, the map resets to the remaining assignments."
      />
      <div className="grid gap-4 lg:grid-cols-[1.12fr_0.88fr]">
        <MapPanel
          sosRequests={missions}
          userLocation={liveLocation || user.location}
          height="600px"
          routeTarget={selectedMission?.location}
          selectedSosId={selectedMission?._id || null}
          onSosSelect={(mission) => setSelectedMissionId(mission._id)}
        />
        <div className="space-y-4">
          <div className="panel p-6">
            <h3 className="font-display text-2xl font-bold text-ink">Current mission route</h3>
            {selectedMission ? (
              <div className="mt-4 space-y-4 text-slate-600">
                <p>
                  <span className="font-semibold text-ink">Citizen:</span> {selectedMission.citizen?.name}
                </p>
                <p>
                  <span className="font-semibold text-ink">Mission type:</span> {humanizeLabel(selectedMission.emergencyType)}
                </p>
                <p>
                  <span className="font-semibold text-ink">Path distance:</span> {routeDistance?.toFixed(1)} km
                </p>
                <p>
                  <span className="font-semibold text-ink">Destination:</span> {selectedMission.location.address || "Shared SOS location"}
                </p>
                {hasArrived ? (
                  <div className="rounded-2xl bg-emerald-50 px-4 py-4 font-semibold text-emerald-700">
                    You have reached your destination - proceed with mission.
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-slate-500">No active assignment yet. Accept an SOS request to see route guidance here.</p>
            )}
          </div>

          <div className="panel p-6">
            <h3 className="font-display text-2xl font-bold text-ink">Assigned citizens</h3>
            <div className="mt-4 space-y-3">
              {missions.map((mission) => (
                <button
                  key={mission._id}
                  type="button"
                  onClick={() => setSelectedMissionId(mission._id)}
                  className={`w-full rounded-2xl border px-4 py-4 text-left ${
                    selectedMission?._id === mission._id ? "border-primary bg-primary/5" : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold capitalize text-ink">{mission.emergencyType} mission</p>
                      <p className="mt-1 text-sm text-slate-500">{mission.citizen?.name}</p>
                    </div>
                    <StatusBadge tone={mission.status}>{humanizeLabel(mission.status)}</StatusBadge>
                  </div>
                </button>
              ))}
              {!missions.length ? <p className="text-slate-500">No current volunteer missions.</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VolunteerMapPage;
