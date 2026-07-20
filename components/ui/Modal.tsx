export function Modal({
  open,
  children,
  maxWidth = 'max-w-md',
  className = '',
}: {
  open: boolean
  children: React.ReactNode
  maxWidth?: string
  className?: string
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className={`bg-white rounded-2xl shadow-lg w-full ${maxWidth} p-6 ${className}`}>{children}</div>
    </div>
  )
}
