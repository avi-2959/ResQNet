import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const reverseGeocode = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { Accept: "application/json" } }
    );

    if (!response.ok) {
      throw new Error("Failed reverse geocoding");
    }

    const data = await response.json();
    return data.display_name || `Lat ${lat}, Lng ${lng}`;
  } catch (_error) {
    return `Lat ${lat}, Lng ${lng}`;
  }
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "citizen",
    locationLabel: "",
    lat: "",
    lng: ""
  });
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  const passwordError = useMemo(() => {
    if (!form.password) {
      return "";
    }

    return passwordPattern.test(form.password)
      ? ""
      : "Password must be at least 8 characters and include upper, lower, and a number.";
  }, [form.password]);

  const handleLocationFill = () => {
    if (!navigator.geolocation) {
      toast.error("GPS location is not available on this device.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        const locationLabel = await reverseGeocode(lat, lng);

        setForm((current) => ({
          ...current,
          lat,
          lng,
          locationLabel
        }));
        setLocating(false);
        toast.success("Current location added");
      },
      () => {
        setLocating(false);
        toast.error("Unable to fetch current location.");
      },
      { enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (passwordError) {
      toast.error("Please use a stronger password.");
      return;
    }

    setLoading(true);

    try {
      const user = await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role: form.role,
        address: form.locationLabel,
        location: form.lat && form.lng ? { lat: Number(form.lat), lng: Number(form.lng) } : undefined
      });
      navigate(`/${user.role}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-grid bg-[size:20px_20px] px-4 py-8">
      <div className="w-full max-w-3xl overflow-hidden rounded-[2rem] border border-white/30 bg-white/80 shadow-soft backdrop-blur-xl">
        <form className="px-7 py-8 sm:px-10" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="kicker">Register</p>
              <h2 className="mt-2 font-display text-4xl font-bold text-ink">Set up your profile</h2>
              <p className="mt-3 text-slate-500">Admins cannot be self-created here.</p>
            </div>
            <Link to="/login" className="btn-secondary shrink-0">
              Login
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <input className="input border-white/50 bg-white/80" placeholder="Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
            <input className="input border-white/50 bg-white/80" placeholder="Email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} required />
            <input className="input border-white/50 bg-white/80" placeholder="Phone" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} required />
            <select className="input border-white/50 bg-white/80" value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}>
              <option value="citizen">Citizen</option>
              <option value="volunteer">Volunteer</option>
            </select>
            <div className="md:col-span-2">
              <input
                className="input border-white/50 bg-white/80"
                placeholder="Location"
                value={form.locationLabel}
                onChange={(event) => setForm((current) => ({ ...current, locationLabel: event.target.value }))}
                required
              />
            </div>
            <div className="md:col-span-2">
              <input
                className={`input bg-white/80 ${passwordError ? "border-emergency text-emergency" : "border-white/50"}`}
                placeholder="Password"
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                required
              />
              {passwordError ? <p className="mt-2 text-sm font-medium text-emergency">{passwordError}</p> : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={handleLocationFill} className="btn-secondary" disabled={locating}>
              {locating ? "Locating..." : "Use current GPS"}
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Creating..." : "Create account"}
            </button>
          </div>

          <p className="mt-5 text-sm text-slate-600">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary">
              Login here
            </Link>
            .
          </p>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
