export default function Loading() {
  return (
    <div className="flex h-screen items-center justify-center bg-slate-950">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
        Loading…
      </div>
    </div>
  );
}
