import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { humanizeLabel } from "../../lib/emergency";

const filters = ["all", "pending", "accepted", "completed", "critical", "flood", "earthquake", "fire", "cyclone", "medical"];

const ManageSOSPage = () => {
  const [sosRequests, setSosRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const loadData = async () => {
      try {
        const [{ data: sosData }, { data: userData }] = await Promise.all([api.get("/sos"), api.get("/users")]);
        setSosRequests(Array.isArray(sosData) ? sosData : []);
        setVolunteers((Array.isArray(userData) ? userData : []).filter((user) => user.role === "volunteer"));
      } catch (_error) {}
    };

    loadData();
  }, []);

  const filteredRequests = useMemo(
    () =>
      sosRequests.filter((request) => {
        if (filter === "all") return true;
        if (["pending", "completed", "accepted"].includes(filter)) return request.status === filter;
        if (filter === "critical") return request.priority === "critical";
        return request.emergencyType === filter;
      }),
    [filter, sosRequests]
  );

  const updateRequest = async (id, payload) => {
    try {
      const { data } = await api.patch(`/sos/${id}/admin`, payload);
      setSosRequests((current) => current.map((request) => (request._id === id ? data : request)));
      toast.success("SOS updated");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update SOS");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin SOS"
        title="Manage SOS"
        subtitle="Filter incidents by status, priority, or disaster type, then assign volunteers and update priority or status from the same screen."
      />
      <div className="panel flex flex-wrap gap-3 bg-white/75 p-4 backdrop-blur-xl">
        {filters.map((value) => (
          <button
            key={value}
            type="button"
            className={`rounded-full px-4 py-2 font-semibold capitalize ${
              filter === value ? "bg-slate-950 text-white shadow-soft" : "bg-slate-100 text-slate-700"
            }`}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {filteredRequests.map((request) => (
          <div key={request._id} className="panel bg-white/75 p-6 backdrop-blur-xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl font-bold capitalize text-ink">{request.emergencyType} request</h3>
                  <StatusBadge tone={request.priority}>{humanizeLabel(request.priority)}</StatusBadge>
                  <StatusBadge tone={request.status}>{humanizeLabel(request.status)}</StatusBadge>
                </div>
                <p className="mt-2 text-slate-600">{request.message}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-500">
                  <span>Citizen: {request.citizen?.name}</span>
                  <span>People affected: {request.peopleStuck}</span>
                  <span>Volunteer: {request.assignedVolunteer?.name || "Not assigned"}</span>
                  <span>Location: {request.location?.address || "Shared coordinates"}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 md:grid-cols-4">
              <select
                className="input border-white/50 bg-white/80"
                value={request.assignedVolunteer?._id || ""}
                onChange={(event) => updateRequest(request._id, { assignedVolunteer: event.target.value || null })}
              >
                <option value="">Assign volunteer</option>
                {volunteers.map((volunteer) => (
                  <option key={volunteer._id} value={volunteer._id}>
                    {volunteer.name}
                  </option>
                ))}
              </select>
              <select className="input border-white/50 bg-white/80" value={request.priority} onChange={(event) => updateRequest(request._id, { priority: event.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <select className="input border-white/50 bg-white/80" value={request.status} onChange={(event) => updateRequest(request._id, { status: event.target.value })}>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="on_the_way">On The Way</option>
                <option value="reached">Reached</option>
                <option value="completed">Completed</option>
                <option value="closed">Closed</option>
              </select>
              <button type="button" className="btn-secondary" onClick={() => updateRequest(request._id, { status: "closed" })}>
                Close request
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ManageSOSPage;
