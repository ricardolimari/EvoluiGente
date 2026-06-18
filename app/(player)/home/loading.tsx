import { Skeleton } from '@/components/ui/Skeleton'

export default function Loading() {
  return (
    <div>
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-4 w-56 mt-3" />
      <div className="space-y-4 mt-6">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    </div>
  )
}
