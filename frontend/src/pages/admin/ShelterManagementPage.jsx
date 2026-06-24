import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";

const initialForm = {
  name: "",
  bedsTotal: "",
  bedsAvailable: "",
  foodAvailable: true,
  medicalSupport: false,
  phone: "",
  status: "open",
  address: "",
  lat: "",
  lng: ""
};

const ShelterManagementPage = () => {
  const [shelters, setShelters] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [locating, setLocating] = useState(false);

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { Accept: "application/json" } }
      );

      if (!response.ok) {
        throw new Error("Reverse geocoding failed");
      }

      const data = await response.json();
      return data.display_name || `Lat ${lat}, Lng ${lng}`;
    } catch (_error) {
      return `Lat ${lat}, Lng ${lng}`;
    }
  };

  const loadShelters = async () => {
    try {
      const { data } = await api.get("/shelters");
      setShelters(Array.isArray(data) ? data : []);
    } catch (_error) {}
  };

  useEffect(() => {
    loadShelters();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        name: form.name,
        bedsTotal: Number(form.bedsTotal),
        bedsAvailable: Number(form.bedsAvailable),
        foodAvailable: form.foodAvailable,
        medicalSupport: form.medicalSupport,
        phone: form.phone,
        status: form.status,
        location: {
          address: form.address,
          lat: Number(form.lat),
          lng: Number(form.lng)
        }
      };

      if (editingId) {
        await api.put(`/shelters/${editingId}`, payload);
        toast.success("Shelter updated");
      } else {
        await api.post("/shelters", payload);
        toast.success("Shelter saved");
      }

      setForm(initialForm);
      setEditingId(null);
      loadShelters();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save shelter");
    }
  };

  const fillCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("GPS location is not available on this device.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        const address = await reverseGeocode(lat, lng);
        setForm((current) => ({ ...current, lat, lng, address }));
        setLocating(false);
        toast.success("Shelter location filled from GPS");
      },
      () => {
        setLocating(false);
        toast.error("Unable to fetch location.");
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin shelters"
        title="Shelters"
        subtitle="Add shelters with beds, phone, address, open status, food, and medical support, while reviewing all existing shelters on the right."
      />
      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <form className="panel grid gap-4 bg-white/75 p-6 backdrop-blur-xl" onSubmit={handleSubmit}>
          <h3 className="font-display text-2xl font-bold text-ink">Add shelter</h3>
          <input className="input border-white/50 bg-white/80" placeholder="Shelter name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
          <div className="grid gap-4 md:grid-cols-2">
            <input className="input border-white/50 bg-white/80" placeholder="Total number of beds" value={form.bedsTotal} onChange={(event) => setForm((current) => ({ ...current, bedsTotal: event.target.value }))} required />
            <input className="input border-white/50 bg-white/80" placeholder="Number of beds available" value={form.bedsAvailable} onChange={(event) => setForm((current) => ({ ...current, bedsAvailable: event.target.value }))} required />
          </div>
          <input className="input border-white/50 bg-white/80" placeholder="Phone number of the shelter" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
          <input className="input border-white/50 bg-white/80" placeholder="Address" value={form.address} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} required />
          <div className="grid gap-4 md:grid-cols-2">
            <input className="input border-white/50 bg-white/80" placeholder="Latitude" value={form.lat} onChange={(event) => setForm((current) => ({ ...current, lat: event.target.value }))} required />
            <input className="input border-white/50 bg-white/80" placeholder="Longitude" value={form.lng} onChange={(event) => setForm((current) => ({ ...current, lng: event.target.value }))} required />
          </div>
          <button type="button" className="btn-secondary" onClick={fillCurrentLocation} disabled={locating}>
            {locating ? "Locating..." : "Auto GPS location"}
          </button>
          <select className="input border-white/50 bg-white/80" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
            <option value="open">Open</option>
            <option value="full">Full</option>
            <option value="closed">Closed</option>
          </select>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
            <input type="checkbox" checked={form.medicalSupport} onChange={(event) => setForm((current) => ({ ...current, medicalSupport: event.target.checked }))} />
            Medical support available
          </label>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
            <input type="checkbox" checked={form.foodAvailable} onChange={(event) => setForm((current) => ({ ...current, foodAvailable: event.target.checked }))} />
            Food available
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn-primary">
              {editingId ? "Update shelter" : "Add shelter"}
            </button>
            {editingId ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(initialForm);
                }}
              >
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>

        <div className="grid gap-4">
          {shelters.map((shelter) => (
            <div key={shelter._id} className="panel bg-white/75 p-5 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">{shelter.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{shelter.location.address}</p>
                </div>
                <StatusBadge tone={shelter.status}>{shelter.status}</StatusBadge>
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>{shelter.bedsAvailable}/{shelter.bedsTotal} beds available</p>
                <p>{shelter.foodAvailable ? "Food available" : "Food not available"}</p>
                <p>{shelter.medicalSupport ? "Medical support available" : "No medical support"}</p>
                <p>{shelter.phone ? `Phone: ${shelter.phone}` : "Phone not added"}</p>
              </div>
              <button
                type="button"
                className="btn-secondary mt-4"
                onClick={() => {
                  setEditingId(shelter._id);
                  setForm({
                    name: shelter.name,
                    bedsTotal: shelter.bedsTotal,
                    bedsAvailable: shelter.bedsAvailable,
                    foodAvailable: shelter.foodAvailable,
                    medicalSupport: shelter.medicalSupport,
                    phone: shelter.phone,
                    status: shelter.status,
                    address: shelter.location?.address || "",
                    lat: shelter.location?.lat ?? "",
                    lng: shelter.location?.lng ?? ""
                  });
                }}
              >
                Edit shelter
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShelterManagementPage;
