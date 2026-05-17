export default function SummaryCard({ title, value, subtitle }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-slate-900/75 p-4 shadow-lg shadow-black/20">
      <p className="text-xs uppercase tracking-[0.16em] text-amber-200/80">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {subtitle ? <p className="mt-1 text-sm text-slate-300">{subtitle}</p> : null}
    </div>
  );
}
