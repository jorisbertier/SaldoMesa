import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { useTransactionEditor } from './TransactionEditorProvider'

/** Opens the form with its type already chosen. */
export function NewEntryButtons({ className }: { className?: string }) {
  const { openNew } = useTransactionEditor()
  return (
    <div className={cn('flex gap-2', className)}>
      <Button variant="secondary" className="flex-1" onClick={() => openNew('expense')}>
        <ArrowUpRight aria-hidden className="size-5" />
        Egreso
      </Button>
      <Button className="flex-1" onClick={() => openNew('income')}>
        <ArrowDownLeft aria-hidden className="size-5" />
        Ingreso
      </Button>
    </div>
  )
}
