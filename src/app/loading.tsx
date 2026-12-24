export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4" role="status">
      <span className="w-12 h-20 rounded-xl border-[3px] border-navy-900 overflow-hidden flex items-end p-1">
        <span className="w-full rounded-md bg-primary animate-[charge_1.4s_ease-in-out_infinite]" />
      </span>
      <span className="text-sm font-semibold text-navy-700">Loading</span>
    </div>
  );
}
