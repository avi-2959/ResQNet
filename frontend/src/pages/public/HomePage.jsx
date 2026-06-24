import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BellAlertIcon,
  BoltIcon,
  ChartBarIcon,
  FireIcon,
  GlobeAsiaAustraliaIcon,
  HeartIcon,
  MapPinIcon,
  ShieldCheckIcon
} from "@heroicons/react/24/outline";
import api from "../../api/client";

const featureCards = [
  {
    title: "Real-Time Coordination",
    description: "Live SOS dispatch and volunteer matching happen the moment a case is raised.",
    icon: BellAlertIcon
  },
  {
    title: "Smart Analytics",
    description: "Charts and maps reflect the actual data stored in the platform.",
    icon: ChartBarIcon
  },
  {
    title: "Resource Management",
    description: "Track beds, medicine, food, boats, water, and relief stock from one place.",
    icon: ShieldCheckIcon
  }
];

const disasterCoverage = [
  { label: "Flood", icon: GlobeAsiaAustraliaIcon },
  { label: "Earthquake", icon: BoltIcon },
  { label: "Fire", icon: FireIcon },
  { label: "Cyclone", icon: BellAlertIcon },
  { label: "Medical Emergency", icon: HeartIcon },
  { label: "Landslide", icon: MapPinIcon }
];

const useAnimatedCounters = (items) => {
  const [values, setValues] = useState(items.map(() => 0));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setValues((current) =>
        current.map((value, index) => {
          const target = items[index].value;
          const step = Math.max(1, Math.ceil(Math.max(target, 1) / 24));
          return value + step >= target ? target : value + step;
        })
      );
    }, 40);

    return () => window.clearInterval(timer);
  }, [items]);

  return values;
};

const HomePage = () => {
  const [overview, setOverview] = useState({
    shelterCount: 0,
    volunteerCount: 0,
    resolvedCount: 0,
    alertCount: 0
  });
  const [alerts, setAlerts] = useState([]);

  const counterTargets = useMemo(
    () => [
      { label: "SOS Resolved Today", value: overview.resolvedCount },
      { label: "Active Volunteers", value: overview.volunteerCount },
      { label: "Active Shelters", value: overview.shelterCount },
      { label: "Live Alerts", value: overview.alertCount }
    ],
    [overview]
  );
  const counters = useAnimatedCounters(counterTargets);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [{ data: overviewData }, { data: alertData }] = await Promise.all([
          api.get("/stats/overview"),
          api.get("/alerts")
        ]);

        setOverview({
          shelterCount: overviewData.shelterCount || 0,
          volunteerCount: overviewData.volunteerCount || 0,
          resolvedCount: overviewData.resolvedCount || 0,
          alertCount: overviewData.alertCount || 0
        });
        setAlerts(alertData.slice(0, 3));
      } catch (_error) {}
    };

    loadData();
  }, []);

  const statsDeck = [
    { label: "Resolved Today", value: overview.resolvedCount.toLocaleString() },
    { label: "Volunteers", value: overview.volunteerCount.toLocaleString() },
    { label: "Shelters", value: overview.shelterCount.toLocaleString() },
    { label: "Alerts", value: overview.alertCount.toLocaleString() }
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-grid bg-[size:20px_20px] text-ink">
      <div className="mx-auto max-w-7xl px-4 py-5">
        <header className="panel flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="kicker">ResQNet</p>
            <h1 className="mt-2 font-display text-3xl font-bold">Connecting Help When Seconds Matter</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="btn-primary">Login</Link>
            <Link to="/login" className="btn-secondary">Live Alerts</Link>
            <Link to="/login" className="btn-danger">Emergency SOS</Link>
            <Link to="/register" className="btn-primary">Get Started</Link>
          </div>
        </header>

        <section className="mt-6 grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="relative overflow-hidden rounded-[2rem] bg-hero-mesh px-6 py-10 text-white shadow-glow sm:px-10 sm:py-14">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.16),transparent_18%),radial-gradient(circle_at_80%_30%,rgba(255,255,255,0.12),transparent_16%),radial-gradient(circle_at_70%_70%,rgba(230,57,70,0.18),transparent_20%)]" />
            <div className="relative z-10 max-w-2xl">
              <p className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white/80">
                Live map + real-time coordination
              </p>
              <h2 className="mt-6 font-display text-5xl font-extrabold leading-tight sm:text-6xl">ResQNet</h2>
              <p className="mt-3 text-2xl font-semibold text-white/[0.92]">Connecting Help When Seconds Matter</p>
              <p className="mt-5 max-w-xl text-lg leading-8 text-white/[0.78]">
                Real-time disaster response platform for rescue coordination, shelter discovery, volunteer matching, and emergency alerts.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="rounded-2xl bg-white px-6 py-3 font-semibold text-primary">Get Started</Link>
                <Link to="/login" className="rounded-2xl bg-slate-950 px-6 py-3 font-semibold text-white">Login</Link>
                <Link to="/map" className="rounded-2xl border border-white/25 bg-white/10 px-6 py-3 font-semibold text-white">See Live Demo</Link>
                <Link to="/login" className="rounded-2xl bg-emergency px-6 py-3 font-semibold text-white">Emergency SOS</Link>
              </div>
            </div>
          </div>

          <div className="panel-dark relative overflow-hidden px-6 py-8">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.09),transparent_48%)]" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-white/[0.55]">Live Overview</p>
                  <h3 className="mt-2 font-display text-2xl font-bold">Current platform data</h3>
                </div>
                <div className="rounded-full bg-success/20 px-4 py-2 text-sm font-semibold text-emerald-200">Network Active</div>
              </div>

              <div className="relative mt-8 h-[420px] overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.02),rgba(255,255,255,0.08))]">
                <div className="absolute inset-8 rounded-[2rem] border border-dashed border-white/10" />
                <div className="absolute left-[18%] top-[18%] h-20 w-20 rounded-full bg-primary/25 blur-2xl" />
                <div className="absolute right-[20%] top-[30%] h-24 w-24 rounded-full bg-emergency/20 blur-2xl" />
                <div className="absolute bottom-[20%] left-[45%] h-24 w-24 rounded-full bg-success/20 blur-2xl" />
                <svg viewBox="0 0 320 440" className="absolute inset-0 h-full w-full opacity-80">
                  <path
                    d="M128 27L176 42L205 69L197 98L218 133L208 168L233 214L223 260L204 279L184 325L150 363L154 396L130 413L104 394L89 360L60 325L67 290L42 255L50 217L36 176L55 147L63 112L84 79L101 42Z"
                    fill="rgba(255,255,255,0.06)"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="3"
                  />
                </svg>
                {[
                  { top: "22%", left: "38%", tone: "bg-emergency", label: "Flood" },
                  { top: "35%", left: "48%", tone: "bg-warning", label: "Shelter" },
                  { top: "48%", left: "42%", tone: "bg-success", label: "Volunteer" },
                  { top: "58%", left: "34%", tone: "bg-primary", label: "HQ" }
                ].map((marker) => (
                  <div key={marker.label} className="floating-marker absolute" style={{ top: marker.top, left: marker.left }}>
                    <div className={`pulse-ring relative flex h-7 w-7 items-center justify-center rounded-full ${marker.tone}`}>
                      <div className="h-3 w-3 rounded-full bg-white" />
                    </div>
                  </div>
                ))}

                <div className="absolute bottom-4 left-4 right-4 grid gap-3 sm:grid-cols-2">
                  {statsDeck.map((item) => (
                    <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3 text-sm text-white/80">
                      <p>{item.label}</p>
                      <p className="mt-1 text-xl font-bold text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 overflow-hidden rounded-[2rem] bg-slate-950 px-5 py-3 text-white">
          <div className="flex flex-wrap gap-5 text-sm font-semibold">
            {alerts.length ? alerts.map((alert) => (
              <div key={alert._id} className="alert-slide flex items-center gap-3 text-white/[0.85]">
                <BellAlertIcon className="h-5 w-5 text-emergency" />
                <span>{alert.message}</span>
                <span className="text-white/[0.45]">{alert.affectedArea}</span>
              </div>
            )) : <div className="text-white/70">No live alerts available yet.</div>}
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {counterTargets.map((item, index) => (
            <div key={item.label} className="metric-card">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{item.label}</p>
              <p className="mt-4 font-display text-4xl font-extrabold text-ink">
                {counters[index].toLocaleString()}
              </p>
            </div>
          ))}
        </section>

        <section className="mt-10">
          <div className="grid gap-4 md:grid-cols-3">
            {featureCards.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="metric-card p-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Icon className="h-7 w-7" />
                  </div>
                  <h4 className="mt-5 text-2xl font-bold text-ink">{card.title}</h4>
                  <p className="mt-3 leading-7 text-slate-600">{card.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-10 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="panel p-7">
            <p className="kicker">Disaster Coverage</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {disasterCoverage.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="font-semibold text-slate-700">{item.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel-dark relative overflow-hidden p-7">
            <div className="absolute right-8 top-8 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative z-10 rounded-[2rem] border border-white/10 bg-slate-900/80 p-4">
              <div className="rounded-[1.75rem] border border-white/10 bg-slate-950 p-4">
                <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
                  <div className="rounded-[1.5rem] bg-slate-900 p-4">
                    <div className="mb-4 h-2 w-24 rounded-full bg-emergency/80" />
                    <p className="text-sm text-white/60">Latest alerts</p>
                    <div className="mt-4 space-y-3">
                      {alerts.length ? alerts.map((alert) => (
                        <div key={alert._id} className="rounded-2xl bg-white/[0.06] px-4 py-3 text-sm text-white/80">
                          {alert.message}
                        </div>
                      )) : <div className="rounded-2xl bg-white/[0.06] px-4 py-3 text-sm text-white/80">No live alert data yet.</div>}
                    </div>
                  </div>
                  <div className="rounded-[1.5rem] bg-slate-900 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {statsDeck.map((item) => (
                        <div key={item.label} className="rounded-2xl bg-white/[0.06] p-4">
                          <p className="text-xs uppercase tracking-[0.16em] text-white/[0.45]">{item.label}</p>
                          <p className="mt-3 text-2xl font-bold text-white">{item.value}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 rounded-2xl bg-white/[0.06] p-4">
                      <div className="flex items-center justify-between text-sm text-white/60">
                        <span>Live overview</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-12 rounded-[2rem] bg-slate-950 px-6 py-8 text-white">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-display text-3xl font-bold">ResQNet</p>
              <p className="mt-2 text-white/[0.65]">Connecting Help When Seconds Matter</p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-white/70">
              <Link to="/" className="hover:text-white">Home</Link>
              <Link to="/login" className="hover:text-white">Dashboard</Link>
              <Link to="/map" className="hover:text-white">Live Demo</Link>
              <Link to="/offline-guide" className="hover:text-white">Privacy</Link>
            </div>
          </div>
          <p className="mt-6 text-sm text-white/[0.45]">© 2026 ResQNet. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
};

export default HomePage;
