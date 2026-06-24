import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatCard from "../../components/StatCard";

const pieColors = ["#0F4C81", "#E63946", "#F4A261", "#2A9D8F", "#7C93C3"];

const AdminDashboardPage = () => {
  const [stats, setStats] = useState({
    activeSOS: 0,
    criticalRequests: 0,
    availableVolunteers: 0,
    totalShelters: 0,
    shelterOccupancy: 0,
    lowResources: 0,
    sosByType: [],
    rescueTrend: [],
    zoneBreakdown: [],
    activityFeed: [],
    resolvedToday: 0,
    avgRescueTimeMinutes: 0,
    bedsAvailable: 0,
    resourceTotals: {
      water: 0,
      fuel: 0
    }
  });

  useEffect(() => {
    const loadStats = async () => {
      try {
        const { data } = await api.get("/stats/admin");
        setStats(data);
      } catch (_error) {}
    };

    loadStats();
  }, []);

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin dashboard"
        title="Dashboard"
        subtitle="All statistics on this screen come from the current database state: active SOS, volunteers, shelters, resources, and recorded incidents."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Active SOS" value={stats.activeSOS} hint="Open incidents in the network" accent="from-primary to-sky-400" dark />
        <StatCard label="Critical Requests" value={stats.criticalRequests} hint="High-risk incidents needing fast action" accent="from-emergency to-warning" dark />
        <StatCard label="Available Volunteers" value={stats.availableVolunteers} hint="Currently marked available" accent="from-success to-emerald-300" dark />
        <StatCard label="Shelters Available" value={stats.totalShelters} hint="Total shelter records in the system" accent="from-warning to-yellow-300" dark />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="panel p-6">
          <h3 className="font-display text-2xl font-bold text-ink">SOS Requests Trend</h3>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.rescueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#0F4C81" strokeWidth={3} dot={{ fill: "#E63946", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-6">
          <h3 className="font-display text-2xl font-bold text-ink">Disaster Type Breakdown</h3>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.sosByType} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110}>
                  {stats.sosByType.map((entry, index) => (
                    <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="panel p-6">
          <h3 className="font-display text-2xl font-bold text-ink">Requests By Area</h3>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.zoneBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#2A9D8F" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-dark p-6">
          <h3 className="font-display text-2xl font-bold text-white">Live Activity Feed</h3>
          <div className="mt-5 space-y-3">
            {stats.activityFeed.length ? stats.activityFeed.map((item, index) => (
              <div key={`${item.type}-${item.createdAt}-${index}`} className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white/80">
                <span className="text-sm text-white/[0.45]">#{index + 1}</span>
                <p className="mt-1 font-medium">{item.message}</p>
              </div>
            )) : <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 text-white/80">No recent activity yet.</div>}
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/[0.06] p-4">Low Resources: {stats.lowResources}</div>
            <div className="rounded-2xl bg-white/[0.06] p-4">Resolved Today: {stats.resolvedToday}</div>
            <div className="rounded-2xl bg-white/[0.06] p-4">Avg Rescue Time: {stats.avgRescueTimeMinutes} min</div>
            <div className="rounded-2xl bg-white/[0.06] p-4">Beds Available: {stats.bedsAvailable}</div>
            <div className="rounded-2xl bg-white/[0.06] p-4">Water Units Left: {stats.resourceTotals?.water || 0}</div>
            <div className="rounded-2xl bg-white/[0.06] p-4">Fuel Units Left: {stats.resourceTotals?.fuel || 0}</div>
          </div>
        </div>
      </div>

      <div className="panel p-6">
        <h3 className="font-display text-2xl font-bold text-ink">Response Pressure Overview</h3>
        <div className="mt-6 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.rescueTrend}>
              <defs>
                <linearGradient id="adminPressure" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E63946" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#E63946" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
              <XAxis dataKey="label" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke="#E63946" fill="url(#adminPressure)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
