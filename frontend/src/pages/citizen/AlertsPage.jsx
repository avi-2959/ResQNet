import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatTime, humanizeLabel } from "../../lib/emergency";
import { getDistanceKm } from "../../lib/location";
import { getSocket } from "../../lib/socket";

const AlertsPage = () => {
  const { token, user } = useAuth();
  const [alerts, setAlerts] = useState([]);

  const isNearby = (alert) => {
    const distance = getDistanceKm(user.location, alert.location);
    if (distance === null) {
      return true;
    }

    return distance <= (alert.radiusKm || 25);
  };

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const { data } = await api.get("/alerts");
        setAlerts((Array.isArray(data) ? data : []).filter(isNearby));
      } catch (_error) {}
    };

    loadAlerts();

    const socket = getSocket(token);
    const handleNewAlert = (payload) => {
      if (!isNearby(payload) || payload.active === false) {
        return;
      }

      setAlerts((current) => [payload, ...current]);
    };
    const handleAlertUpdate = (payload) =>
      setAlerts((current) =>
        payload.active === false ? current.filter((item) => item._id !== payload._id) : current
      );
    socket.on("alert:new", handleNewAlert);
    socket.on("alert:updated", handleAlertUpdate);

    return () => {
      socket.off("alert:new", handleNewAlert);
      socket.off("alert:updated", handleAlertUpdate);
    };
  }, [token, user]);

  const liveAlerts = useMemo(
    () => [...alerts].sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt)),
    [alerts]
  );

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Alert center"
        title="Live alerts"
        subtitle="Each alert includes a short summary plus the exact date and time the warning was applied."
      />
      <div className="grid gap-4">
        {liveAlerts.map((alert) => (
          <div key={alert._id} className="panel p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-bold text-ink">{alert.message}</h3>
                <p className="mt-2 text-slate-500">{alert.affectedArea}</p>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-400">
                  <span>Date applied: {formatDate(alert.createdAt)}</span>
                  <span>Time applied: {formatTime(alert.createdAt)}</span>
                </div>
              </div>
              <StatusBadge tone={alert.priority}>{humanizeLabel(alert.priority)}</StatusBadge>
            </div>
          </div>
        ))}
        {!liveAlerts.length ? <div className="panel p-6 text-slate-500">No live alerts available right now.</div> : null}
      </div>
    </div>
  );
};

export default AlertsPage;
