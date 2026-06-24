import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatTime, humanizeLabel } from "../../lib/emergency";
import { getSocket } from "../../lib/socket";

const MySOSRequestsPage = () => {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const { data } = await api.get("/sos");
        setRequests(Array.isArray(data) ? data : []);
      } catch (_error) {}
    };

    loadRequests();

    const socket = getSocket(token);
    const syncRequest = (payload) => {
      setRequests((current) => {
        const exists = current.some((item) => item._id === payload._id);
        if (!exists) {
          return current;
        }

        return current.map((item) => (item._id === payload._id ? payload : item));
      });
    };

    socket.on("sos:status", syncRequest);
    socket.on("sos:updated", syncRequest);

    return () => {
      socket.off("sos:status", syncRequest);
      socket.off("sos:updated", syncRequest);
    };
  }, [token]);

  const sortedRequests = useMemo(
    () => [...requests].sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt)),
    [requests]
  );

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Citizen requests"
        title="My SOS requests"
        subtitle="Every SOS you send appears here with a short summary, current priority, and live volunteer status."
      />
      <div className="grid gap-4">
        {sortedRequests.map((request) => (
          <div key={request._id} className="panel p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl font-bold capitalize text-ink">{request.emergencyType} SOS request</h3>
                  <StatusBadge tone={request.priority}>{humanizeLabel(request.priority)}</StatusBadge>
                </div>
                <p className="text-slate-600">{request.message}</p>
                <div className="grid gap-3 text-sm text-slate-500 sm:grid-cols-2">
                  <p>No. of people affected: {request.peopleStuck}</p>
                  <p>Injury reported: {request.injured ? "Yes" : "No"}</p>
                  <p>Note: {request.message}</p>
                  <p>Volunteer: {request.assignedVolunteer?.name || "Waiting to be assigned"}</p>
                  <p>Created: {formatDate(request.createdAt)}</p>
                  <p>Time: {formatTime(request.createdAt)}</p>
                </div>
              </div>

              <div className="flex min-w-[180px] flex-col items-start gap-3 rounded-[1.5rem] bg-slate-50 px-4 py-4 lg:items-end">
                <StatusBadge tone={request.status}>{humanizeLabel(request.status)}</StatusBadge>
                <p className="text-sm text-slate-500">Priority: {humanizeLabel(request.priority)}</p>
                {request.etaMinutes ? <p className="text-sm text-slate-500">ETA: {request.etaMinutes} min</p> : null}
              </div>
            </div>
          </div>
        ))}
        {sortedRequests.length === 0 ? (
          <div className="panel p-6 text-slate-500">No SOS requests yet.</div>
        ) : null}
      </div>
    </div>
  );
};

export default MySOSRequestsPage;
