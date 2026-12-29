/**
 * Skeleton loading card — matches Room card layout exactly to prevent layout shift.
 * Uses the .skeleton CSS class (shimmer animation defined in index.css).
 */
export default function RoomSkeleton() {
  return (
    <div className="bg-white shadow-xl flex flex-col" aria-hidden="true">
      {/* Image placeholder */}
      <div className="h-56 skeleton" />

      {/* Stats strip placeholder */}
      <div className="max-w-[220px] mx-auto h-[56px] -translate-y-1/2 w-full skeleton" />

      {/* Content */}
      <div className="px-6 pb-6 -mt-4 space-y-3 flex flex-col items-center">
        <div className="h-5 skeleton rounded w-2/3" />
        <div className="h-3 skeleton rounded w-full" />
        <div className="h-3 skeleton rounded w-4/5" />
        <div className="h-3 skeleton rounded w-5/6" />
        {/* CTA buttons */}
        <div className="flex gap-3 w-full mt-4 pt-2">
          <div className="flex-1 h-11 skeleton rounded" />
          <div className="flex-1 h-11 skeleton rounded" />
        </div>
      </div>
    </div>
  );
}
