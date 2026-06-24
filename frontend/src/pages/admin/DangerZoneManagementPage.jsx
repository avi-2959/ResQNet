import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";

const defaultForm = {
  type: "flood",
  severity: "high",
  radiusKm: 2,
  lat: "",
  lng: "",
  label: "",
  description: ""
};

const DangerZoneManagementPage = () => {
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(defaultForm);

  const loadZones = async () => {
    try {
      const { data } = await api.get("/danger-zones");
      setZones(data);
    } catch (_error) {}
  };

  useEffect(() => {
    loadZones();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await api.post("/danger-zones", {
        type: form.type,
        severity: form.severity,
        radiusKm: Number(form.radiusKm),
        location: {
          lat: Number(form.lat),
          lng: Number(form.lng),
          label: form.label
        },
        description: form.description
      });
      toast.success("Danger zone added");
      setForm(defaultForm);
      loadZones();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add danger zone");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="Danger Zone Management" subtitle="Admins can draw and maintain flood, fire, and earthquake risk zones used for warnings and map overlays." />
      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <form className="panel grid gap-4 p-6" onSubmit={handleSubmit}>
          <select className="input" value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}>
            <option value="flood">Flood</option>
            <option value="earthquake">Earthquake</option>
            <option value="fire">Fire</option>
            <option value="cyclone">Cyclone</option>
            <option value="other">Other</option>
          </select>
          <select className="input" value={form.severity} onChange={(event) => setForm((current) => ({ ...current, severity: event.target.value }))}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <input className="input" placeholder="Radius in km" value={form.radiusKm} onChange={(event) => setForm((current) => ({ ...current, radiusKm: event.target.value }))} />
          <input className="input" placeholder="Latitude" value={form.lat} onChange={(event) => setForm((current) => ({ ...current, lat: event.target.value }))} required />
          <input className="input" placeholder="Longitude" value={form.lng} onChange={(event) => setForm((current) => ({ ...current, lng: event.target.value }))} required />
          <input className="input" placeholder="Location label" value={form.label} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} />
          <textarea className="input" rows="4" placeholder="Description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          <button type="submit" className="btn-primary">
            Add danger zone
          </button>
        </form>

        <div className="space-y-4">
          <MapPanel dangerZones={zones} height="320px" />
          <div className="panel p-6">
            <div className="space-y-3">
              {zones.map((zone) => (
                <div key={zone._id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold capitalize">{zone.type}</p>
                      <p className="text-sm text-slate-500">{zone.location.label || zone.description}</p>
                    </div>
                    <StatusBadge tone={zone.severity}>{zone.severity}</StatusBadge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DangerZoneManagementPage;

