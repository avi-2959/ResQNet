import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { disconnectSocket, getSocket } from "./lib/socket";
import AppShell from "./components/AppShell";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AlertBroadcastPage from "./pages/admin/AlertBroadcastPage";
import AnalyticsDashboardPage from "./pages/admin/AnalyticsDashboardPage";
import DangerZoneManagementPage from "./pages/admin/DangerZoneManagementPage";
import HeatmapPage from "./pages/admin/HeatmapPage";
import ManageSOSPage from "./pages/admin/ManageSOSPage";
import ResourceShortagePage from "./pages/admin/ResourceShortagePage";
import ResourceTrackingPage from "./pages/admin/ResourceTrackingPage";
import ShelterManagementPage from "./pages/admin/ShelterManagementPage";
import VolunteerManagementPage from "./pages/admin/VolunteerManagementPage";
import AlertsPage from "./pages/citizen/AlertsPage";
import CitizenDashboardPage from "./pages/citizen/CitizenDashboardPage";
import MySOSRequestsPage from "./pages/citizen/MySOSRequestsPage";
import SendSOSPage from "./pages/citizen/SendSOSPage";
import ShelterFinderPage from "./pages/citizen/ShelterFinderPage";
import HomePage from "./pages/public/HomePage";
import LoginPage from "./pages/public/LoginPage";
import OfflineGuidePage from "./pages/public/OfflineGuidePage";
import RegisterPage from "./pages/public/RegisterPage";
import LiveMapPage from "./pages/shared/LiveMapPage";
import AcceptedTasksPage from "./pages/volunteer/AcceptedTasksPage";
import NearbySOSPage from "./pages/volunteer/NearbySOSPage";
import VolunteerDashboardPage from "./pages/volunteer/VolunteerDashboardPage";
import VolunteerMapPage from "./pages/volunteer/VolunteerMapPage";

const RoleHome = () => {
  const { user } = useAuth();
  return <Navigate to={`/${user.role}`} replace />;
};

const App = () => {
  const { token, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }

    const socket = getSocket(token);
    socket.on("user:role-updated", (payload) => {
      if (payload.userId === user?.id || payload.userId === user?._id) {
        navigate(`/${payload.role}`, { replace: true });
      }
    });

    return () => {
      socket.off("user:role-updated");
    };
  }, [navigate, token, user]);

  useEffect(() => {
    if (isAuthenticated && ["/login", "/register"].includes(location.pathname)) {
      navigate(`/${user.role}`, { replace: true });
    }
  }, [isAuthenticated, location.pathname, navigate, user]);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/welcome" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/offline-guide" element={<OfflineGuidePage />} />
      <Route path="/map" element={<LiveMapPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<RoleHome />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["citizen"]} />}>
        <Route element={<AppShell />}>
          <Route path="/citizen" element={<CitizenDashboardPage />} />
          <Route path="/citizen/sos/new" element={<SendSOSPage />} />
          <Route path="/citizen/sos" element={<MySOSRequestsPage />} />
          <Route path="/citizen/shelters" element={<ShelterFinderPage />} />
          <Route path="/citizen/alerts" element={<AlertsPage />} />
          <Route path="/citizen/live-map" element={<LiveMapPage />} />
          <Route path="/citizen/guide" element={<OfflineGuidePage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["volunteer"]} />}>
        <Route element={<AppShell />}>
          <Route path="/volunteer" element={<VolunteerDashboardPage />} />
          <Route path="/volunteer/nearby-sos" element={<NearbySOSPage />} />
          <Route path="/volunteer/tasks" element={<AcceptedTasksPage />} />
          <Route path="/volunteer/map" element={<VolunteerMapPage />} />
          <Route path="/volunteer/live-map" element={<LiveMapPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route element={<AppShell />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/live-map" element={<LiveMapPage />} />
          <Route path="/admin/manage-sos" element={<ManageSOSPage />} />
          <Route path="/admin/danger-zones" element={<DangerZoneManagementPage />} />
          <Route path="/admin/shelters" element={<ShelterManagementPage />} />
          <Route path="/admin/resources" element={<ResourceTrackingPage />} />
          <Route path="/admin/shortages" element={<ResourceShortagePage />} />
          <Route path="/admin/volunteers" element={<VolunteerManagementPage />} />
          <Route path="/admin/alerts" element={<AlertBroadcastPage />} />
          <Route path="/admin/analytics" element={<AnalyticsDashboardPage />} />
          <Route path="/admin/heatmap" element={<HeatmapPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
