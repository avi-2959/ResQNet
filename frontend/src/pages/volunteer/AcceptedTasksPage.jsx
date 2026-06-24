import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/client";
import SectionTitle from "../../components/SectionTitle";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { getStatusStepIndex, humanizeLabel } from "../../lib/emergency";
import { getSocket } from "../../lib/socket";

const taskSteps = ["accepted", "on_the_way", "reached", "completed"];

const AcceptedTasksPage = () => {
  const { user, token } = useAuth();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const { data } = await api.get("/sos");
        setTasks(
          Array.isArray(data)
            ? data.filter((task) => task.assignedVolunteer?._id === (user._id || user.id))
            : []
        );
      } catch (_error) {}
    };

    loadTasks();

    const socket = getSocket(token);
    const syncTask = (payload) => {
      if (payload.assignedVolunteer?._id !== (user._id || user.id)) {
        return;
      }

      setTasks((current) => {
        const exists = current.some((item) => item._id === payload._id);
        if (!exists) {
          return [payload, ...current];
        }

        return current.map((item) => (item._id === payload._id ? payload : item));
      });
    };

    socket.on("sos:updated", syncTask);

    return () => {
      socket.off("sos:updated", syncTask);
    };
  }, [token, user]);

  const orderedTasks = useMemo(
    () =>
      [...tasks].sort((left, right) => {
        if (left.status === "completed" && right.status !== "completed") {
          return 1;
        }
        if (left.status !== "completed" && right.status === "completed") {
          return -1;
        }
        return new Date(right.createdAt) - new Date(left.createdAt);
      }),
    [tasks]
  );

  const updateStatus = async (taskId, status) => {
    try {
      const { data } = await api.patch(`/sos/${taskId}/status`, { status });
      toast.success(`Mission marked ${humanizeLabel(status)}`);
      setTasks((current) => current.map((task) => (task._id === taskId ? data : task)));
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update task");
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        eyebrow="Volunteer missions"
        title="Missions"
        subtitle="Accepted is automatic. Move each mission forward to On the Way, Reached, and Completed in order."
      />
      <div className="grid gap-4">
        {orderedTasks.map((task) => {
          const currentIndex = getStatusStepIndex(task.status);

          return (
            <div key={task._id} className="panel p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xl font-bold capitalize text-ink">{task.emergencyType} mission</h3>
                    <StatusBadge tone={task.priority}>{humanizeLabel(task.priority)}</StatusBadge>
                  </div>
                  <p className="mt-2 text-slate-600">{task.message}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
                    <span>Citizen name: {task.citizen?.name}</span>
                    <span>Phone: {task.citizen?.phone}</span>
                    <span>ETA: {task.etaMinutes || 8} min</span>
                  </div>
                </div>
                <StatusBadge tone={task.status}>{humanizeLabel(task.status)}</StatusBadge>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                {taskSteps.map((step, index) => {
                  const isCurrent = task.status === step;
                  const isDisabled = task.status === "completed" || index > currentIndex + 1 || index < currentIndex;

                  return (
                    <button
                      key={step}
                      type="button"
                      disabled={isDisabled || isCurrent}
                      onClick={() => updateStatus(task._id, step)}
                      className={`rounded-full px-4 py-2 font-semibold ${
                        isCurrent
                          ? "bg-ink text-white"
                          : isDisabled
                            ? "cursor-not-allowed bg-slate-100 text-slate-400"
                            : "bg-primary text-white"
                      }`}
                    >
                      {humanizeLabel(step)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {orderedTasks.length === 0 ? <div className="panel p-6 text-slate-500">No accepted missions right now.</div> : null}
      </div>
    </div>
  );
};

export default AcceptedTasksPage;
