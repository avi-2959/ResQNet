import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    email: "",
    password: ""
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const user = await login(form);
      navigate(`/${user.role}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-grid bg-[size:20px_20px] px-4 py-8">
      <div className="w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/30 bg-white/80 shadow-soft backdrop-blur-xl">
        <form className="flex flex-col justify-center px-7 py-8 sm:px-10" onSubmit={handleSubmit}>
          <p className="kicker">Login</p>
          <h2 className="mt-2 font-display text-4xl font-bold text-ink">Welcome back</h2>
          <p className="mt-3 text-slate-500">Login with your existing citizen, volunteer, or admin account.</p>

          <div className="mt-8 space-y-4">
            <input
              className="input border-white/50 bg-white/80"
              placeholder="Email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              required
            />
            <input
              className="input border-white/50 bg-white/80"
              placeholder="Password"
              type="password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              required
            />
          </div>

          <button className="btn-primary mt-6 w-full" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>

          <div className="mt-5 text-sm text-slate-600">
            Create an account if you dont have one{" "}
            <Link to="/register" className="font-semibold text-primary">
              here
            </Link>
            .
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
