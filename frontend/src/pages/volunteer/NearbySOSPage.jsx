import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { humanizeLabel } from "../../lib/emergency";
import { getDistanceKm } from "../../lib/location";
import { getSocket } from "../../lib/socket";
import useUserLocation from "../../hooks/useUserLocation";

const priorityWeight = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3
};

const NearbySOSPage = () => {
  const { user, token } = useAuth();
  const liveLocation = useUserLocation(true);
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const { data } = await api.get("/sos");
        setRequests(Array.isArray(data) ? data : []);
      } catch (_error) {}
    };

    loadRequests();

    const socket = getSocket(token);
    const syncRequest = (payload) => {
      setRequests((current) => {
        const exists = current.some((item) => item._id === payload._id);

        if (!exists) {
          return [payload, ...current];
        }

        return current.map((item) => (item._id === payload._id ? payload : item));
      });
    };

    socket.on("sos:new", syncRequest);
    socket.on("sos:updated", syncRequest);

    return () => {
      socket.off("sos:new", syncRequest);
      socket.off("sos:updated", syncRequest);
    };
  }, [token]);

  const rankedRequests = useMemo(
    () =>
      requests
        .filter((request) => request.status === "pending" && !request.assignedVolunteer)
        .map((request) => ({
          ...request,
          distance: getDistanceKm(liveLocation || user.location, request.location)
        }))
        .sort((left, right) => {
          const priorityGap = priorityWeight[left.priority] - priorityWeight[right.priority];
          if (priorityGap !== 0) {
            return priorityGap;
          }
          return (left.distance || Number.MAX_VALUE) - (right.distance || Number.MAX_VALUE);
        }),
    [liveLocation, requests, user.location]
  );

  const acceptMission = async (id) => {
    try {
      const { data } = await api.patch(`/sos/${id}/assign`, { etaMinutes: 8 });
      toast.success(`Mission accepted for ${data.citizen?.name || "citizen"}`);
      setRequests((current) => current.filter((request) => request._id !== id));
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to accept mission");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Volunteer SOS queue"
        title="Nearby SOS requests"
        subtitle="Only unassigned nearby SOS requests appear here. Once you add one to your mission list, it disappears for the other volunteers."
      />
      <div className="grid gap-4">
        {rankedRequests.map((request) => (
          <div key={request._id} className="panel p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl font-bold capitalize text-ink">{request.emergencyType} rescue</h3>
                  <StatusBadge tone={request.priority}>{humanizeLabel(request.priority)}</StatusBadge>
                </div>
                <p className="mt-2 text-slate-600">{request.message}</p>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">
                  <span>{request.citizen?.name || "Citizen"}</span>
                  <span>{request.distance?.toFixed(1)} km away</span>
                  <span>{request.peopleStuck} people affected</span>
                  <span>{request.injured ? "Injury reported" : "No injury reported"}</span>
                </div>
              </div>
              <div className="flex flex-col items-start gap-3">
                <StatusBadge tone={request.status}>{humanizeLabel(request.status)}</StatusBadge>
                <button type="button" className="btn-primary" onClick={() => acceptMission(request._id)}>
                  Add to mission
                </button>
              </div>
            </div>
          </div>
        ))}
        {rankedRequests.length === 0 ? <div className="panel p-6 text-slate-500">No unassigned SOS requests are nearby right now.</div> : null}
      </div>
    </div>
  );
};

export default NearbySOSPage;
