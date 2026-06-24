const StatCard = ({ label, value, hint, accent = "from-primary to-sky-400", trend, dark = false }) => (
  <div className={`${dark ? "panel-dark" : "metric-card"} relative`}>
    <div className={`mb-5 h-2 rounded-full bg-gradient-to-r ${accent}`} />
    <p className={`text-xs uppercase tracking-[0.24em] ${dark ? "text-white/60" : "text-slate-500"}`}>{label}</p>
    <p className={`mt-4 text-4xl font-extrabold ${dark ? "text-white" : "text-ink"}`}>{value}</p>
    {hint ? <p className={`mt-2 text-sm ${dark ? "text-white/70" : "text-slate-500"}`}>{hint}</p> : null}
    {trend ? (
      <div className={`mt-5 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${dark ? "bg-white/10 text-white/80" : "bg-slate-100 text-slate-600"}`}>
        {trend}
      </div>
    ) : null}
  </div>
);

export default StatCard;
