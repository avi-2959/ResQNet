import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { formatDate, formatTime, humanizeLabel } from "../../lib/emergency";

const initialForm = {
  message: "",
  affectedArea: "",
  lat: "",
  lng: "",
  radiusKm: 25,
  priority: "warning",
  channels: ["app"]
};

const AlertBroadcastPage = () => {
  const [alerts, setAlerts] = useState([]);
  const [form, setForm] = useState(initialForm);

  const loadAlerts = async () => {
    try {
      const { data } = await api.get("/alerts/admin/all");
      setAlerts(Array.isArray(data) ? data : []);
    } catch (_error) {}
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await api.post("/alerts", {
        message: form.message,
        affectedArea: form.affectedArea,
        priority: form.priority,
        channels: ["app"],
        radiusKm: Number(form.radiusKm || 25),
        location: form.lat && form.lng ? {
          lat: Number(form.lat),
          lng: Number(form.lng),
          address: form.affectedArea
        } : undefined
      });
      toast.success("Alert broadcast sent");
      setForm(initialForm);
      loadAlerts();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to send alert");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin alerts"
        title="Alert Broadcast"
        subtitle="Add an alert message, choose the affected location, select one priority type, and send the alert into the live notification system."
      />
      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <form className="panel grid gap-4 bg-white/75 p-6 backdrop-blur-xl" onSubmit={handleSubmit}>
          <textarea className="input border-white/50 bg-white/80" rows="5" placeholder="Alert message" value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} required />
          <input className="input border-white/50 bg-white/80" placeholder="Location / affected area" value={form.affectedArea} onChange={(event) => setForm((current) => ({ ...current, affectedArea: event.target.value }))} required />
          <div className="grid gap-4 md:grid-cols-3">
            <input className="input border-white/50 bg-white/80" placeholder="Latitude" value={form.lat} onChange={(event) => setForm((current) => ({ ...current, lat: event.target.value }))} required />
            <input className="input border-white/50 bg-white/80" placeholder="Longitude" value={form.lng} onChange={(event) => setForm((current) => ({ ...current, lng: event.target.value }))} required />
            <input className="input border-white/50 bg-white/80" placeholder="Radius (km)" value={form.radiusKm} onChange={(event) => setForm((current) => ({ ...current, radiusKm: event.target.value }))} required />
          </div>
          <select className="input border-white/50 bg-white/80" value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <button type="submit" className="btn-primary">
            Send Alert
          </button>
        </form>

        <div className="grid gap-4">
          {alerts.map((alert) => (
            <div key={alert._id} className="panel bg-white/75 p-5 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">{alert.message}</h3>
                  <p className="mt-1 text-sm text-slate-500">{alert.affectedArea}</p>
                </div>
                <StatusBadge tone={alert.priority}>{humanizeLabel(alert.priority)}</StatusBadge>
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">
                <span>{formatDate(alert.createdAt)}</span>
                <span>{formatTime(alert.createdAt)}</span>
                <span>{alert.createdBy?.name || "Admin"} - {alert.createdBy?.role || "admin"}</span>
                <span>{alert.active ? "Active" : "Closed"}</span>
              </div>
              {alert.active ? (
                <button
                  type="button"
                  className="btn-secondary mt-4"
                  onClick={async () => {
                    try {
                      await api.patch(`/alerts/${alert._id}/close`);
                      toast.success("Alert closed");
                      loadAlerts();
                    } catch (error) {
                      toast.error(error.response?.data?.message || "Unable to close alert");
                    }
                  }}
                >
                  Close alert
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AlertBroadcastPage;
