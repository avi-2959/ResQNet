import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";

const roleChoices = ["citizen", "volunteer", "admin"];

const VolunteerManagementPage = () => {
  const [users, setUsers] = useState([]);

  const loadUsers = async () => {
    try {
      const { data } = await api.get("/users");
      setUsers(data);
    } catch (_error) {}
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const changeRole = async (userId, role) => {
    try {
      const { data } = await api.patch(`/users/${userId}/role`, { role });
      setUsers((current) => current.map((user) => (user._id === userId ? data : user)));
      toast.success("Role updated by admin");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update role");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Admin users"
        title="Users and role management"
        subtitle="Review every user, their current role, and their status, then change roles from the admin controls when needed."
      />
      <div className="panel overflow-hidden bg-white/75 backdrop-blur-xl">
        <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-4 border-b border-slate-200 px-6 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
          <span>User</span>
          <span>Current Role</span>
          <span>Status</span>
          <span>Admin Action</span>
        </div>
        {users.map((user) => (
          <div key={user._id} className="grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-4 border-b border-slate-100 px-6 py-4">
            <div>
              <p className="font-semibold text-ink">{user.name}</p>
              <p className="text-sm text-slate-500">{user.email}</p>
            </div>
            <div className="flex items-center">
              <StatusBadge tone={user.role === "admin" ? "critical" : user.role === "volunteer" ? "accepted" : "medium"}>
                {user.role}
              </StatusBadge>
            </div>
            <div className="flex items-center text-sm text-slate-600">
              {user.role === "volunteer" ? (user.availability ? "Available" : "Unavailable") : "N/A"}
            </div>
            <div>
              <select className="input" value={user.role} onChange={(event) => changeRole(user._id, event.target.value)}>
                {roleChoices.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VolunteerManagementPage;
