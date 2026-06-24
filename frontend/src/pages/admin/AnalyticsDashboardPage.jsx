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

const pieColors = ["#0F4C81", "#E63946", "#F4A261", "#2A9D8F", "#7C93C3"];

const AnalyticsDashboardPage = () => {
  const [stats, setStats] = useState({
    rescueTrend: [],
    sosByType: [],
    statusBreakdown: [],
    zoneBreakdown: [],
    priorityBreakdown: [],
    hourlyHeatmap: [],
    funnel: [],
    avgRescueTimeMinutes: 0,
    resolvedToday: 0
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
      <SectionTitle eyebrow="Admin analytics" title="Analytics" subtitle="Every chart below is based on current records in the database: requests, statuses, timestamps, resources, and shelter capacity." />

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="panel p-6">
          <h3 className="font-display text-2xl font-bold text-ink">Daily SOS Trend</h3>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.rescueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#0F4C81" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-6">
          <h3 className="font-display text-2xl font-bold text-ink">Disaster Type Share</h3>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.sosByType} dataKey="value" nameKey="name" innerRadius={65} outerRadius={110}>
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

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="panel p-6">
          <h3 className="font-display text-xl font-bold text-ink">Resolved vs Pending Cases</h3>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    {
                      name: "Resolved",
                      value: stats.statusBreakdown
                        .filter((entry) => ["completed", "closed"].includes(entry.name))
                        .reduce((total, entry) => total + entry.value, 0)
                    },
                    {
                      name: "Pending",
                      value: stats.statusBreakdown
                        .filter((entry) => !["completed", "closed"].includes(entry.name))
                        .reduce((total, entry) => total + entry.value, 0)
                    }
                  ]}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={88}
                >
                  {[0, 1].map((index) => (
                    <Cell key={`status-slice-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-6">
          <h3 className="font-display text-xl font-bold text-ink">Requests By Area</h3>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.zoneBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#F4A261" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-6">
          <h3 className="font-display text-xl font-bold text-ink">Priority Mix</h3>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.priorityBreakdown}>
                <defs>
                  <linearGradient id="priorityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2A9D8F" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#2A9D8F" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#2A9D8F" fill="url(#priorityFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <div className="panel p-6">
          <h3 className="font-display text-2xl font-bold text-ink">Most Affected Hours</h3>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.hourlyHeatmap}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d9e6f2" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={3} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#E63946" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-dark p-6">
          <h3 className="font-display text-2xl font-bold text-white">Response Funnel</h3>
          <div className="mt-6 space-y-4">
            {stats.funnel.map((step) => (
              <div key={step.label}>
                <div className="mb-2 flex items-center justify-between text-sm text-white/[0.72]">
                  <span>{step.label}</span>
                  <span>{step.value}</span>
                </div>
                <div className="h-4 rounded-full bg-white/10">
                  <div
                    className="h-4 rounded-full bg-gradient-to-r from-primary via-warning to-emergency"
                    style={{
                      width: `${stats.funnel[0]?.value ? (step.value / stats.funnel[0].value) * 100 : 0}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/[0.06] p-4">Resolved Today: {stats.resolvedToday}</div>
            <div className="rounded-2xl bg-white/[0.06] p-4">Avg Rescue Time: {stats.avgRescueTimeMinutes} min</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboardPage;
