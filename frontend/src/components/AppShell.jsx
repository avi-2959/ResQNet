import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightOnRectangleIcon,
  Bars3BottomLeftIcon,
  BellIcon,
  BookOpenIcon,
  BuildingOffice2Icon,
  ChartBarSquareIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ExclamationTriangleIcon,
  HomeModernIcon,
  LifebuoyIcon,
  MapIcon,
  ShieldCheckIcon,
  Squares2X2Icon,
  UserCircleIcon,
  UserGroupIcon
} from "@heroicons/react/24/outline";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatTime, humanizeLabel } from "../lib/emergency";
import { getDistanceKm } from "../lib/location";
import { getSocket } from "../lib/socket";

const navigationByRole = {
  citizen: [
    { to: "/citizen", label: "Dashboard", icon: Squares2X2Icon },
    { to: "/citizen/sos/new", label: "Emergency SOS", icon: ExclamationTriangleIcon },
    { to: "/citizen/shelters", label: "Nearby Shelters", icon: BuildingOffice2Icon },
    { to: "/citizen/live-map", label: "Live Map", icon: MapIcon },
    { to: "/citizen/sos", label: "My Requests", icon: ShieldCheckIcon },
    { to: "/citizen/guide", label: "Guide", icon: BookOpenIcon },
    { to: "/citizen/alerts", label: "Alerts", icon: BellIcon }
  ],
  volunteer: [
    { to: "/volunteer", label: "Dashboard", icon: Squares2X2Icon },
    { to: "/volunteer/nearby-sos", label: "SOS Requests", icon: ExclamationTriangleIcon },
    { to: "/volunteer/tasks", label: "Missions", icon: ShieldCheckIcon },
    { to: "/volunteer/map", label: "Map", icon: MapIcon },
    { to: "/volunteer/live-map", label: "Live Map", icon: BellIcon }
  ],
  admin: [
    { to: "/admin", label: "Dashboard", icon: Squares2X2Icon },
    { to: "/admin/live-map", label: "Live Map", icon: MapIcon },
    { to: "/admin/manage-sos", label: "SOS Requests", icon: ExclamationTriangleIcon },
    { to: "/admin/volunteers", label: "Volunteers", icon: UserGroupIcon },
    { to: "/admin/shelters", label: "Shelters", icon: BuildingOffice2Icon },
    { to: "/admin/resources", label: "Resources", icon: ShieldCheckIcon },
    { to: "/admin/analytics", label: "Analytics", icon: ChartBarSquareIcon },
    { to: "/admin/heatmap", label: "Heatmap", icon: BellIcon },
    { to: "/admin/alerts", label: "Alerts", icon: HomeModernIcon }
  ]
};

const pageTitleMap = {
  "/citizen": "Dashboard",
  "/citizen/sos/new": "Emergency SOS",
  "/citizen/shelters": "Nearby Shelters",
  "/citizen/live-map": "Live Map",
  "/citizen/sos": "My Requests",
  "/citizen/guide": "Guide",
  "/citizen/alerts": "Alerts",
  "/volunteer": "Dashboard",
  "/volunteer/nearby-sos": "SOS Requests",
  "/volunteer/tasks": "Missions",
  "/volunteer/map": "Map",
  "/volunteer/live-map": "Live Map",
  "/admin": "Dashboard",
  "/admin/live-map": "Live Map",
  "/admin/manage-sos": "SOS Requests",
  "/admin/volunteers": "Volunteers",
  "/admin/shelters": "Shelters",
  "/admin/resources": "Resources",
  "/admin/analytics": "Analytics",
  "/admin/heatmap": "Heatmap",
  "/admin/alerts": "Alerts"
};

const playNotificationSound = () => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(740, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(920, context.currentTime + 0.16);
    gainNode.gain.setValueAtTime(0.0001, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.05, context.currentTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.24);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.26);
  } catch (_error) {}
};

const createNotification = ({
  id,
  title,
  detail,
  sourceName,
  sourceRole,
  createdAt = new Date().toISOString(),
  seen = false
}) => ({
  id,
  title,
  detail,
  sourceName,
  sourceRole,
  createdAt,
  seen
});

const AppShell = () => {
  const { logout, user, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const links = navigationByRole[user.role] || [];
  const [collapsed, setCollapsed] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const initializedNotifications = useRef(false);

  const currentPageTitle = pageTitleMap[location.pathname] || "Dashboard";

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        if (user.role === "admin") {
          const [{ data: sos }, { data: alerts }, { data: resources }, { data: shelters }] = await Promise.all([
            api.get("/sos"),
            api.get("/alerts"),
            api.get("/resources"),
            api.get("/shelters")
          ]);

          const initialNotifications = [
            ...(Array.isArray(sos) ? sos.slice(0, 5).map((item) =>
              createNotification({
                id: `sos-${item._id}`,
                title: "New SOS request submitted",
                detail: `${humanizeLabel(item.emergencyType)} - ${item.message}`,
                sourceName: item.citizen?.name || "Citizen",
                sourceRole: item.citizen?.role || "citizen",
                createdAt: item.createdAt,
                seen: true
              })
            ) : []),
            ...(Array.isArray(alerts) ? alerts.slice(0, 4).map((item) =>
              createNotification({
                id: `alert-${item._id}`,
                title: "Alert sent",
                detail: `${item.message} - ${item.affectedArea}`,
                sourceName: item.createdBy?.name || "Admin panel",
                sourceRole: item.createdBy?.role || "admin",
                createdAt: item.createdAt,
                seen: true
              })
            ) : []),
            ...(Array.isArray(resources) ? resources.filter((item) => item.quantity <= item.threshold).slice(0, 3).map((item) =>
              createNotification({
                id: `resource-${item._id}`,
                title: "Resource low warning",
                detail: `${item.name} is low in ${item.zone}`,
                sourceName: "System monitor",
                sourceRole: "admin",
                createdAt: item.updatedAt,
                seen: true
              })
            ) : []),
            ...(Array.isArray(shelters) ? shelters.slice(0, 3).map((item) =>
              createNotification({
                id: `shelter-${item._id}`,
                title: "Shelter updated",
                detail: `${item.name} is ${item.status}`,
                sourceName: "Admin panel",
                sourceRole: "admin",
                createdAt: item.updatedAt,
                seen: true
              })
            ) : [])
          ]
            .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
            .slice(0, 12);

          setNotifications(initialNotifications);
          initializedNotifications.current = true;
          return;
        }

        const { data } = await api.get("/sos");
        const initialNotifications = (Array.isArray(data) ? data : []).slice(0, 10).map((item) =>
          createNotification({
            id: `sos-${item._id}`,
            title: item.status === "pending" ? "SOS request submitted" : `SOS ${humanizeLabel(item.status)}`,
            detail: `${humanizeLabel(item.emergencyType)} - ${item.message}`,
            sourceName: item.assignedVolunteer?.name || item.citizen?.name || user.name,
            sourceRole: item.assignedVolunteer ? "volunteer" : "citizen",
            createdAt: item.updatedAt || item.createdAt,
            seen: true
          })
        );

        setNotifications(initialNotifications);
        initializedNotifications.current = true;
      } catch (_error) {}
    };

    loadNotifications();
  }, [user]);

  useEffect(() => {
    const socket = getSocket(token);

    const pushNotification = (notification) => {
      setNotifications((current) => {
        const next = [notification, ...current.filter((item) => item.id !== notification.id)].slice(0, 20);
        return next;
      });

      if (initializedNotifications.current) {
        playNotificationSound();
      }
    };

    const handleSosNew = (payload) => {
      if (user.role === "citizen" && payload.citizen?._id !== (user._id || user.id)) {
        return;
      }

      pushNotification(
        createNotification({
          id: `sos-${payload._id}-${payload.updatedAt || payload.createdAt}`,
          title: "New SOS request submitted",
          detail: `${humanizeLabel(payload.emergencyType)} - ${payload.message}`,
          sourceName: payload.citizen?.name || "Citizen",
          sourceRole: payload.citizen?.role || "citizen",
          createdAt: payload.createdAt
        })
      );
    };

    const handleSosUpdated = (payload) => {
      if (user.role === "citizen" && payload.citizen?._id !== (user._id || user.id)) {
        return;
      }

      const acceptedByVolunteer = payload.status === "accepted" && payload.assignedVolunteer?.name;

      pushNotification(
        createNotification({
          id: `sos-update-${payload._id}-${payload.updatedAt}`,
          title: acceptedByVolunteer ? "Volunteer accepted request" : "SOS status updated",
          detail: acceptedByVolunteer
            ? `${payload.assignedVolunteer.name} accepted ${humanizeLabel(payload.emergencyType)}`
            : `${humanizeLabel(payload.emergencyType)} is now ${humanizeLabel(payload.status)}`,
          sourceName: payload.assignedVolunteer?.name || payload.citizen?.name || "Response network",
          sourceRole: payload.assignedVolunteer ? "volunteer" : payload.citizen?.role || "citizen",
          createdAt: payload.updatedAt || payload.createdAt
        })
      );
    };

    const handleAlert = (payload) => {
      if (!isAlertRelevant(payload)) {
        return;
      }

      pushNotification(
        createNotification({
          id: `alert-${payload._id}-${payload.updatedAt || payload.createdAt}`,
          title: "Alert sent",
          detail: `${payload.message} - ${payload.affectedArea}`,
          sourceName: payload.createdBy?.name || "Admin panel",
          sourceRole: payload.createdBy?.role || "admin",
          createdAt: payload.createdAt
        })
      );
    };

    const handleAlertUpdated = (payload) => {
      if (payload.active === false) {
        setNotifications((current) => current.filter((item) => !item.id.startsWith(`alert-${payload._id}`)));
      }
    };

    const handleShelter = (payload) => {
      pushNotification(
        createNotification({
          id: `shelter-${payload._id}-${payload.updatedAt || payload.createdAt}`,
          title: "Shelter updated",
          detail: `${payload.name} status: ${humanizeLabel(payload.status)}`,
          sourceName: "Admin panel",
          sourceRole: "admin",
          createdAt: payload.updatedAt || payload.createdAt
        })
      );
    };

    const handleResource = (payload) => {
      pushNotification(
        createNotification({
          id: `resource-${payload._id}-${payload.updatedAt || payload.createdAt}`,
          title: payload.quantity <= payload.threshold ? "Resource low warning" : "Resource updated",
          detail: `${payload.name} - ${payload.quantity} ${payload.unit} in ${payload.zone}`,
          sourceName: "Admin panel",
          sourceRole: "admin",
          createdAt: payload.updatedAt || payload.createdAt
        })
      );
    };

    socket.on("sos:new", handleSosNew);
    socket.on("sos:updated", handleSosUpdated);
    socket.on("sos:status", handleSosUpdated);
    socket.on("alert:new", handleAlert);
    socket.on("alert:updated", handleAlertUpdated);
    socket.on("shelter:updated", handleShelter);
    socket.on("resource:updated", handleResource);

    return () => {
      socket.off("sos:new", handleSosNew);
      socket.off("sos:updated", handleSosUpdated);
      socket.off("sos:status", handleSosUpdated);
      socket.off("alert:new", handleAlert);
      socket.off("alert:updated", handleAlertUpdated);
      socket.off("shelter:updated", handleShelter);
      socket.off("resource:updated", handleResource);
    };
  }, [token, user]);

  useEffect(() => {
    if (trayOpen) {
      setNotifications((current) => current.map((item) => ({ ...item, seen: true })));
    }
  }, [trayOpen]);

  const unseenCount = useMemo(
    () => notifications.filter((item) => !item.seen).length,
    [notifications]
  );

  const isAlertRelevant = (alert) => {
    if (user.role === "admin") {
      return true;
    }

    if (alert.active === false) {
      return false;
    }

    const distance = getDistanceKm(user.location, alert.location);
    if (distance === null) {
      return true;
    }

    return distance <= (alert.radiusKm || 25);
  };

  return (
    <div className="min-h-screen bg-grid bg-[size:20px_20px] pb-24 lg:pb-0">
      <div className="mx-auto flex min-h-screen max-w-[1600px] gap-6 px-4 py-4 lg:px-6">
        <aside className={`panel-dark hidden flex-col p-6 transition-all duration-300 lg:flex ${collapsed ? "w-[104px]" : "w-[310px]"}`}>
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <div className="rounded-2xl bg-white/10 p-3 text-white">
                <LifebuoyIcon className="h-6 w-6" />
              </div>
              {!collapsed ? (
                <div>
                  <p className="font-display text-2xl font-bold text-white">ResQNet</p>
                  <p className="text-sm text-white/[0.65]">Connecting help when it matters</p>
                </div>
              ) : null}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((current) => !current)}
              className="rounded-2xl border border-white/10 bg-white/5 p-2 text-white/80"
            >
              {collapsed ? <ChevronDoubleRightIcon className="h-5 w-5" /> : <ChevronDoubleLeftIcon className="h-5 w-5" />}
            </button>
          </div>

          <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/[0.06] p-5">
            {!collapsed ? <p className="text-xs uppercase tracking-[0.28em] text-white/[0.55]">Logged In As</p> : null}
            <p className={`mt-3 font-bold capitalize text-white ${collapsed ? "text-center text-lg" : "text-2xl"}`}>{user.role}</p>
            {!collapsed ? <p className="mt-1 text-sm text-white/70">{user.name}</p> : null}
            {!collapsed ? (
              <div className="mt-5 rounded-2xl bg-gradient-to-r from-primary/90 via-[#153b69] to-emergency/85 px-4 py-3 text-sm font-semibold text-white shadow-glow">
                Command grid online
              </div>
            ) : null}
          </div>

          <nav className="mt-8 flex flex-1 flex-col gap-2">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  end
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                      isActive ? "bg-white text-night shadow-glow" : "text-white/70 hover:bg-white/[0.08] hover:text-white"
                    } ${collapsed ? "justify-center" : ""}`
                  }
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5" />
                  {!collapsed ? item.label : null}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-3 font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            {!collapsed ? "Logout" : null}
          </button>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <header className="panel border border-white/15 bg-white/70 px-5 py-4 shadow-soft backdrop-blur-xl sm:px-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCollapsed((current) => !current)}
                  className="hidden rounded-2xl border border-slate-200 bg-white p-3 text-slate-600 lg:inline-flex"
                >
                  <Bars3BottomLeftIcon className="h-5 w-5" />
                </button>
                <div>
                  <p className="kicker">{user.role} workspace</p>
                  <h1 className="mt-2 font-display text-3xl font-bold text-ink">{currentPageTitle}</h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setTrayOpen((current) => !current)}
                    className="relative rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-700 shadow-sm"
                  >
                    <BellIcon className="h-5 w-5" />
                    {unseenCount ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-emergency shadow-[0_0_16px_rgba(230,57,70,0.7)]" /> : null}
                  </button>

                  {trayOpen ? (
                    <div className="fixed right-4 top-24 z-[1100] w-[360px] rounded-[1.6rem] border border-slate-200 bg-white p-4 shadow-soft sm:right-6">
                      <div className="flex items-center justify-between">
                        <h2 className="font-semibold text-ink">Notifications</h2>
                        <button type="button" className="text-sm text-slate-400" onClick={() => setTrayOpen(false)}>
                          Close
                        </button>
                      </div>
                      <div className="mt-4 max-h-[70vh] space-y-3 overflow-y-auto pr-1">
                        {notifications.length ? (
                          notifications.map((item) => (
                            <div
                              key={item.id}
                              className={`rounded-2xl border px-4 py-3 ${
                                item.seen ? "border-slate-200 bg-white" : "border-emergency/25 bg-[#fff4f5] shadow-[0_0_24px_rgba(230,57,70,0.08)]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-semibold text-ink">{item.title}</p>
                                  <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
                                </div>
                                {!item.seen ? <span className="mt-1 h-2 w-2 rounded-full bg-emergency" /> : null}
                              </div>
                              <div className="mt-3 flex items-center justify-between gap-3 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                                <span>{item.sourceName} - {item.sourceRole}</span>
                                <span>{formatTime(item.createdAt)}</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                            No notifications right now.
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3">
                  <UserCircleIcon className="h-6 w-6 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-ink">{user.name}</p>
                    <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{user.role}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  className="hidden rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-soft lg:inline-flex"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="page-fade min-w-0">
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="fixed inset-x-3 bottom-3 z-[1000] flex gap-2 overflow-x-auto rounded-[2rem] border border-slate-200 bg-white/90 p-2 shadow-soft backdrop-blur lg:hidden">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              end
              to={item.to}
              className={({ isActive }) =>
                `flex min-w-[92px] flex-col items-center gap-1 rounded-2xl px-2 py-3 text-[11px] font-semibold ${
                  isActive ? "bg-night text-white" : "text-slate-500"
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/");
          }}
          className="flex min-w-[92px] flex-col items-center gap-1 rounded-2xl px-2 py-3 text-[11px] font-semibold text-slate-500"
        >
          <ArrowRightOnRectangleIcon className="h-5 w-5" />
          Logout
        </button>
      </nav>
    </div>
  );
};

export default AppShell;
