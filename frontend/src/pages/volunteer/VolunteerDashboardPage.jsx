import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { humanizeLabel } from "../../lib/emergency";
import { getDistanceKm } from "../../lib/location";
import { getSocket } from "../../lib/socket";
import useUserLocation from "../../hooks/useUserLocation";

const VolunteerDashboardPage = () => {
  const { user, setUser, token } = useAuth();
  const liveLocation = useUserLocation(true);
  const lastLocationRef = useRef(null);
  const [sosRequests, setSosRequests] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data } = await api.get("/sos");
        setSosRequests(Array.isArray(data) ? data : []);
      } catch (_error) {}
    };

    loadDashboard();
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

    socket.on("sos:new", syncRequest);
    socket.on("sos:updated", syncRequest);

    return () => {
      socket.off("sos:new", syncRequest);
      socket.off("sos:updated", syncRequest);
    };
  }, [token]);

  const volunteerId = user._id || user.id;
  const activeMissions = useMemo(
    () =>
      sosRequests.filter(
        (request) =>
          request.assignedVolunteer?._id === volunteerId &&
          !["completed", "closed"].includes(request.status)
      ),
    [sosRequests, volunteerId]
  );

  const allAssigned = useMemo(
    () => sosRequests.filter((request) => request.assignedVolunteer?._id === volunteerId),
    [sosRequests, volunteerId]
  );

  const nearbySOS = useMemo(
    () =>
      sosRequests.filter((request) => {
        if (request.status !== "pending") {
          return false;
        }

        const distance = getDistanceKm(liveLocation || user.location, request.location);
        return distance !== null && distance <= 15;
      }),
    [liveLocation, sosRequests, user.location]
  );

  const completedMissions = allAssigned.filter((task) => task.status === "completed");
  const averageEta = completedMissions.length
    ? Math.round(completedMissions.reduce((total, task) => total + (task.etaMinutes || 0), 0) / completedMissions.length)
    : 0;

  const missionStatusData = useMemo(() => {
    const counts = allAssigned.reduce((accumulator, request) => {
      accumulator[request.status] = (accumulator[request.status] || 0) + 1;
      return accumulator;
    }, {});

    return ["accepted", "on_the_way", "reached", "completed"].map((status) => ({
      name: humanizeLabel(status),
      value: counts[status] || 0
    }));
  }, [allAssigned]);

  const toggleAvailability = async () => {
    try {
      const { data } = await api.patch("/users/me", {
        availability: !user.availability,
        location: liveLocation || user.location
      });
      setUser(data);
      toast.success(`Availability ${data.availability ? "enabled" : "paused"}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update availability");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Volunteer view"
        title={`Welcome ${user.name?.split(" ")[0] || "Volunteer"}`}
        subtitle="Keep your availability obvious, watch nearby emergencies, and manage every active mission from the same dashboard."
      />

      <div className="grid gap-4 xl:grid-cols-[0.7fr_1.3fr]">
        <div className="panel-dark p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-white/[0.55]">Availability</p>
          <h3 className="mt-3 font-display text-4xl font-bold text-white">{user.availability ? "ON" : "OFF"}</h3>
          <p className="mt-3 text-white/70">
            Switch this on when you are ready to receive nearby SOS assignments.
          </p>
          <button
            type="button"
            className={`mt-6 w-full rounded-2xl px-5 py-4 text-lg font-semibold ${
              user.availability ? "bg-emerald-500 text-white" : "bg-white text-slate-900"
            }`}
            onClick={toggleAvailability}
          >
            {user.availability ? "Turn availability OFF" : "Turn availability ON"}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="metric-card">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Nearby Emergencies</p>
            <p className="mt-4 text-4xl font-extrabold text-ink">{nearbySOS.length}</p>
            <p className="mt-2 text-sm text-slate-500">Within 15 km of your live location</p>
          </div>
          <div className="metric-card">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">My Active Missions</p>
            <p className="mt-4 text-4xl font-extrabold text-ink">{activeMissions.length}</p>
            <p className="mt-2 text-sm text-slate-500">Accepted missions still in progress</p>
          </div>
          <div className="metric-card">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Assigned Total</p>
            <p className="mt-4 text-4xl font-extrabold text-ink">{allAssigned.length}</p>
            <p className="mt-2 text-sm text-slate-500">Total SOS requests assigned to you</p>
          </div>
          <div className="metric-card">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Completed Missions</p>
            <p className="mt-4 text-4xl font-extrabold text-ink">{completedMissions.length}</p>
            <p className="mt-2 text-sm text-slate-500">Finished rescue missions</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <MapPanel sosRequests={activeMissions} userLocation={liveLocation || user.location} height="560px" />
        <div className="space-y-4">
          <div className="panel-dark p-6">
            <p className="text-xs uppercase tracking-[0.22em] text-white/[0.55]">Mission Summary</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.06] p-4 text-white/80">Completed Missions: {completedMissions.length}</div>
              <div className="rounded-2xl bg-white/[0.06] p-4 text-white/80">Average ETA Logged: {averageEta} min</div>
              <div className="rounded-2xl bg-white/[0.06] p-4 text-white/80">Assigned Total: {allAssigned.length}</div>
              <div className="rounded-2xl bg-white/[0.06] p-4 text-white/80">Nearby Pending SOS: {nearbySOS.length}</div>
            </div>
          </div>

          <div className="panel p-6">
            <h3 className="font-display text-2xl font-bold text-ink">Current Missions</h3>
            <div className="mt-4 space-y-3">
              {activeMissions.map((task) => (
                <div key={task._id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold capitalize text-ink">{task.emergencyType} mission</p>
                      <p className="text-sm text-slate-500">{task.citizen?.name || "Citizen"}</p>
                    </div>
                    <StatusBadge tone={task.status}>{humanizeLabel(task.status)}</StatusBadge>
                  </div>
                </div>
              ))}
              {activeMissions.length === 0 ? <p className="text-slate-500">No active missions assigned right now.</p> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="panel p-6">
        <p className="kicker">Mission Analytics</p>
        <h3 className="mt-2 font-display text-2xl font-bold text-ink">Actual mission status counts</h3>
        <div className="mt-6 h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={missionStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#E63946" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default VolunteerDashboardPage;
