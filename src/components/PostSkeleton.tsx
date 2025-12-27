import { Skeleton } from "@/components/ui/skeleton";

export function PostSkeleton() {
  return (
    <div className="hn-post-item">
      <div className="flex gap-4">
        <div className="flex flex-col items-center gap-1 min-w-[40px]">
          <Skeleton className="w-6 h-4" />
          <Skeleton className="w-4 h-4" />
        </div>
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-3 w-1/2" />
          <div className="mt-2 p-3 bg-secondary/30 rounded-lg">
            <Skeleton className="h-3 w-20 mb-2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4 mt-1" />
          </div>
        </div>
      </div>
    </div>
  );
}
