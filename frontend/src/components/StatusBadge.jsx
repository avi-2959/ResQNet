const statusClasses = {
  pending: "bg-orange-100 text-orange-700",
  accepted: "bg-blue-100 text-blue-700",
  on_the_way: "bg-indigo-100 text-indigo-700",
  reached: "bg-violet-100 text-violet-700",
  completed: "bg-emerald-100 text-emerald-700",
  closed: "bg-slate-200 text-slate-700",
  info: "bg-sky-100 text-sky-700",
  warning: "bg-amber-100 text-amber-700",
  low: "bg-emerald-100 text-emerald-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-orange-100 text-orange-700",
  critical: "bg-red-100 text-red-700",
  open: "bg-emerald-100 text-emerald-700",
  full: "bg-red-100 text-red-700"
};

const StatusBadge = ({ children, tone }) => (
  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[tone] || "bg-slate-100 text-slate-700"}`}>
    {children}
  </span>
);

export default StatusBadge;
