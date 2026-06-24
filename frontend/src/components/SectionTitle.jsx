const SectionTitle = ({ title, subtitle, action, eyebrow }) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      {eyebrow ? <p className="kicker">{eyebrow}</p> : null}
      <h2 className="mt-2 font-display text-3xl font-bold text-ink">{title}</h2>
      {subtitle ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{subtitle}</p> : null}
    </div>
    {action}
  </div>
);

export default SectionTitle;
