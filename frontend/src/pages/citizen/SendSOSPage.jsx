import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import { emergencyTypes, humanizeLabel } from "../../lib/emergency";

const reverseGeocode = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      {
        headers: {
          Accept: "application/json"
        }
      }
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

const SendSOSPage = () => {
  const navigate = useNavigate();
  const holdTimer = useRef(null);
  const [progress, setProgress] = useState(0);
  const [armed, setArmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [form, setForm] = useState({
    emergencyType: "flood",
    message: "",
    peopleStuck: 1,
    injured: false,
    lat: "",
    lng: "",
    address: ""
  });

  const getLocation = () => {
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

        setForm((current) => ({
          ...current,
          lat,
          lng,
          address
        }));
        setLocating(false);
        toast.success("GPS location captured");
      },
      () => {
        setLocating(false);
        toast.error("Unable to fetch your GPS location.");
      },
      {
        enableHighAccuracy: true
      }
    );
  };

  const beginHold = () => {
    if (armed) {
      return;
    }

    setProgress(0);
    const startedAt = Date.now();

    holdTimer.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const nextProgress = Math.min(100, Math.round((elapsed / 3000) * 100));
      setProgress(nextProgress);

      if (elapsed >= 3000) {
        window.clearInterval(holdTimer.current);
        setArmed(true);
        setProgress(100);
      }
    }, 60);
  };

  const cancelHold = () => {
    if (holdTimer.current) {
      window.clearInterval(holdTimer.current);
    }

    if (!armed) {
      setProgress(0);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!armed) {
      toast.error("Hold the SOS control for 3 seconds first.");
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/sos", {
        emergencyType: form.emergencyType,
        message: form.message,
        peopleStuck: Number(form.peopleStuck || 1),
        injured: form.injured,
        lat: form.lat,
        lng: form.lng,
        address: form.address
      });

      setConnecting(true);
      toast.success("SOS request sent");
      window.setTimeout(() => navigate("/citizen/sos"), 2200);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to send SOS");
    } finally {
      setSubmitting(false);
    }
  };

  if (connecting) {
    return (
      <div className="space-y-6">
        <SectionTitle
          eyebrow="SOS dispatched"
          title="Rescue network activated"
          subtitle="Your SOS has been published. Nearby volunteers are being notified and your request timeline is now live."
        />
        <div className="panel-dark relative overflow-hidden p-10 text-center">
          <div className="radar-loader mx-auto flex h-48 w-48 items-center justify-center rounded-full border border-white/10 bg-white/[0.06]">
            <div className="pulse-ring relative flex h-28 w-28 items-center justify-center rounded-full bg-emergency">
              <span className="font-display text-3xl font-bold text-white">SOS</span>
            </div>
          </div>
          <h3 className="mt-10 font-display text-3xl font-bold text-white">Connecting you to the nearest volunteer...</h3>
          <p className="mt-3 text-white/[0.72]">Your location and incident details have been shared with the response network.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Citizen SOS"
        title="Emergency SOS"
        subtitle="Fill the incident details on the left, use Auto GPS to capture location, then hold the SOS control for 3 seconds to arm it before dispatch."
      />

      <div className="grid gap-4 lg:grid-cols-[1.02fr_0.98fr]">
        <form className="panel grid gap-4 p-6 md:grid-cols-2" onSubmit={handleSubmit}>
          <div className="md:col-span-2">
            <p className="kicker">Incident Type</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {emergencyTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, emergencyType: type }))}
                  className={`rounded-2xl px-4 py-4 text-sm font-semibold capitalize ${
                    form.emergencyType === type ? "bg-primary text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-600">No. of people affected</label>
            <input
              className="input"
              type="number"
              min="1"
              value={form.peopleStuck}
              onChange={(event) => setForm((current) => ({ ...current, peopleStuck: event.target.value }))}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-600">Injury report</label>
            <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
              <input
                type="checkbox"
                checked={form.injured}
                onChange={(event) => setForm((current) => ({ ...current, injured: event.target.checked }))}
              />
              Any injury reported?
            </label>
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-slate-600">Describe what is happening</label>
            <textarea
              className="input"
              rows="5"
              placeholder="Describe what is happening"
              value={form.message}
              onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-600">Latitude</label>
            <input
              className="input"
              placeholder="Latitude"
              value={form.lat}
              onChange={(event) => setForm((current) => ({ ...current, lat: event.target.value }))}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-600">Longitude</label>
            <input
              className="input"
              placeholder="Longitude"
              value={form.lng}
              onChange={(event) => setForm((current) => ({ ...current, lng: event.target.value }))}
              required
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-slate-600">Location / landmark</label>
            <input
              className="input"
              placeholder="Location / landmark"
              value={form.address}
              onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
              required
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-3">
            <button type="button" className="btn-secondary" onClick={getLocation} disabled={locating}>
              {locating ? "Locating..." : "Auto GPS location"}
            </button>
            <button type="submit" className="btn-danger" disabled={!armed || submitting}>
              {submitting ? "Dispatching..." : armed ? "Dispatch SOS" : "Hold to arm first"}
            </button>
          </div>
        </form>

        <div className="panel-dark flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="relative flex h-72 w-72 items-center justify-center rounded-full border border-white/10 bg-white/[0.06]">
            <div className="absolute inset-6 rounded-full border border-white/10" />
            <div className="absolute inset-12 rounded-full border border-white/10" />
            <button
              type="button"
              onMouseDown={beginHold}
              onMouseUp={cancelHold}
              onMouseLeave={cancelHold}
              onTouchStart={beginHold}
              onTouchEnd={cancelHold}
              className="pulse-ring relative flex h-44 w-44 items-center justify-center rounded-full bg-emergency px-6 text-center text-white shadow-glow"
            >
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-white/80">
                  {armed ? "Armed" : "Hold 3 seconds"}
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold leading-tight">
                  {armed ? "Dispatch SOS" : "ARM SOS"}
                </p>
              </div>
            </button>
          </div>
          <div className="mt-8 w-full max-w-sm rounded-full bg-white/10 p-2">
            <div className="h-3 rounded-full bg-white/20">
              <div className="h-3 rounded-full bg-emergency transition-all duration-75" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <p className="mt-4 text-white/70">
            {armed
              ? `SOS armed for ${humanizeLabel(form.emergencyType)}. Press Dispatch SOS in the form to send it.`
              : "Press and hold the red control for 3 seconds to arm SOS."}
          </p>
        </div>
      </div>
    </div>
  );
};

export default SendSOSPage;
