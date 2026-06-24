import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BellAlertIcon,
  BookOpenIcon,
  ExclamationTriangleIcon,
  HomeModernIcon,
  MapIcon
} from "@heroicons/react/24/outline";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../api/client";
import MapPanel from "../../components/MapPanel";
import SectionTitle from "../../components/SectionTitle";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { getZoneRisk, humanizeLabel } from "../../lib/emergency";
import { getDistanceKm } from "../../lib/location";

const quickLinks = [
  {
    title: "Emergency SOS",
    hint: "Press and hold flow with location capture",
    to: "/citizen/sos/new",
    icon: ExclamationTriangleIcon,
    tone: "bg-emergency/10 text-emergency"
  },
  {
    title: "Nearby Shelters",
    hint: "Beds, food, and medical support",
    to: "/citizen/shelters",
    icon: HomeModernIcon,
    tone: "bg-primary/10 text-primary"
  },
  {
    title: "Live Map",
    hint: "Danger zones, volunteers, and shelters",
    to: "/citizen/live-map",
    icon: MapIcon,
    tone: "bg-warning/20 text-warning"
  },
  {
    title: "My Requests",
    hint: "Timeline of accepted and completed help",
    to: "/citizen/sos",
    icon: BellAlertIcon,
    tone: "bg-success/10 text-success"
  },
  {
    title: "Emergency Guide",
    hint: "Flood, earthquake, fire, and medical tips",
    to: "/citizen/guide",
    icon: BookOpenIcon,
    tone: "bg-slate-100 text-slate-700"
  },
  {
    title: "Alerts",
    hint: "Critical warnings and local advisories",
    to: "/citizen/alerts",
    icon: BellAlertIcon,
    tone: "bg-emergency/10 text-emergency"
  }
];

const CitizenDashboardPage = () => {
  const { user } = useAuth();
  const [shelters, setShelters] = useState([]);
  const [sosRequests, setSosRequests] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [shelterResponse, sosResponse, alertResponse] = await Promise.all([
          api.get("/shelters"),
          api.get("/sos"),
          api.get("/alerts")
        ]);

        setShelters(Array.isArray(shelterResponse.data) ? shelterResponse.data : []);
        setSosRequests(Array.isArray(sosResponse.data) ? sosResponse.data : []);
        setAlerts(Array.isArray(alertResponse.data) ? alertResponse.data.slice(0, 5) : []);
      } catch (_error) {}
    };

    loadDashboard();
  }, []);

  const userLocation = user.location;
  const sheltersWithDistance = useMemo(
    () =>
      shelters
        .map((shelter) => ({
          ...shelter,
          distance: getDistanceKm(userLocation, shelter.location)
        }))
        .sort((left, right) => (left.distance || Number.MAX_VALUE) - (right.distance || Number.MAX_VALUE)),
    [shelters, userLocation]
  );

  const nearestShelter = sheltersWithDistance[0];
  const nearbyShelterCount = sheltersWithDistance.filter((shelter) => (shelter.distance || Number.MAX_VALUE) <= 15).length;
  const nearbyIncidentCount = sosRequests.filter((request) => {
    const distance = getDistanceKm(userLocation, request.location);
    return distance !== null && distance <= 12;
  }).length;
  const zoneRisk = getZoneRisk(nearbyIncidentCount);

  const requestStatusData = useMemo(() => {
    const counts = sosRequests.reduce((accumulator, request) => {
      accumulator[request.status] = (accumulator[request.status] || 0) + 1;
      return accumulator;
    }, {});

    return ["pending", "accepted", "on_the_way", "reached", "completed"].map((status) => ({
      name: humanizeLabel(status),
      value: counts[status] || 0
    }));
  }, [sosRequests]);

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Citizen view"
        title={`hello ${user.name?.split(" ")[0] || "Citizen"}`}
        subtitle="Watch your zone risk, track live SOS progress, find nearby shelters, and move quickly from one emergency tool to the next."
      />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="panel-dark relative overflow-hidden p-6">
          <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary/25 blur-3xl" />
          <div className="relative z-10">
            <p className="text-xs uppercase tracking-[0.26em] text-white/[0.55]">Zone Risk</p>
            <h3 className="mt-3 font-display text-4xl font-bold text-white">{zoneRisk}</h3>
            <p className="mt-3 max-w-xl text-white/[0.72]">
              {nearbyIncidentCount} SOS requests are active in your surrounding area right now.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/citizen/sos/new" className="btn-danger">Emergency SOS</Link>
              <Link to="/citizen/live-map" className="rounded-2xl border border-white/[0.15] bg-white/10 px-5 py-3 font-semibold text-white">
                Live Map
              </Link>
            </div>
          </div>
        </div>

        <div className="panel p-6">
          <p className="kicker">Today's Snapshot</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Link to="/citizen/shelters">
              <StatCard
                label="Nearby Shelters"
                value={nearbyShelterCount}
                hint={nearestShelter ? `${nearestShelter.name} is closest` : "Waiting for shelter data"}
                accent="from-primary to-sky-400"
              />
            </Link>
            <Link to="/citizen/sos">
              <StatCard label="My Requests" value={sosRequests.length} hint="Live request timeline" accent="from-emergency to-warning" />
            </Link>
            <Link to="/citizen/alerts">
              <StatCard label="Alerts" value={alerts.length} hint="Critical warnings and advisories" accent="from-warning to-yellow-300" />
            </Link>
            <Link to="/citizen/guide">
              <StatCard label="Safety Guides" value="5" hint="Flood, fire, medical and more" accent="from-success to-emerald-300" />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.title} to={item.to} className="metric-card p-5">
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.tone}`}>
                <Icon className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-2xl font-bold text-ink">{item.title}</h3>
              <p className="mt-2 text-slate-500">{item.hint}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
        <div className="panel p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="kicker">Request Analytics</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">My SOS status breakdown</h3>
            </div>
            <StatusBadge tone={zoneRisk.toLowerCase()}>{zoneRisk} risk</StatusBadge>
          </div>
          <div className="mt-6 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={requestStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#0F4C81" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-6">
          <p className="kicker">Latest Alerts</p>
          <h3 className="mt-2 font-display text-2xl font-bold text-ink">What needs attention now</h3>
          <div className="mt-5 space-y-3">
            {alerts.length ? (
              alerts.map((alert) => (
                <div key={alert._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-ink">{alert.message}</p>
                    <StatusBadge tone={alert.priority}>{humanizeLabel(alert.priority)}</StatusBadge>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{alert.affectedArea}</p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-slate-500">
                No live alerts are active right now.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.12fr_0.88fr]">
        <MapPanel userLocation={userLocation} height="540px" />
        <div className="space-y-4">
          <div className="panel p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-ink">Nearest Shelter</h3>
              {nearestShelter ? <StatusBadge tone={nearestShelter.status}>{nearestShelter.status}</StatusBadge> : null}
            </div>
            {nearestShelter ? (
              <div className="mt-4 space-y-3 text-slate-600">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xl font-semibold text-ink">{nearestShelter.name}</p>
                  <Link to="/citizen/shelters" className="btn-secondary">open</Link>
                </div>
                <p>{nearestShelter.distance?.toFixed(1)} km away</p>
                <p>Beds left: {nearestShelter.bedsAvailable}</p>
                <p>{nearestShelter.foodAvailable ? "Food available" : "Food limited"}</p>
              </div>
            ) : (
              <p className="mt-4 text-slate-500">Shelter data will appear here once available.</p>
            )}
          </div>

          <div className="panel p-6">
            <h3 className="font-display text-2xl font-bold text-ink">Danger Alerts</h3>
            <div className="mt-4 space-y-3">
              {alerts.slice(0, 3).map((alert) => (
                <div key={alert._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-ink">{alert.message}</p>
                    <StatusBadge tone={alert.priority}>{humanizeLabel(alert.priority)}</StatusBadge>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{alert.affectedArea}</p>
                </div>
              ))}
              {!alerts.length ? <p className="text-slate-500">No live alerts at the moment.</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitizenDashboardPage;
