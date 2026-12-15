import { FileText, GraduationCap, Laptop, LifeBuoy, MessagesSquare } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Category } from '@/types'

const icons: Record<Category, LucideIcon> = {
  cv_career: FileText,
  tutoring: GraduationCap,
  interview: MessagesSquare,
  digital_skills: Laptop,
  other: LifeBuoy,
}

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = icons[category]
  return <Icon aria-hidden className={className} />
}
