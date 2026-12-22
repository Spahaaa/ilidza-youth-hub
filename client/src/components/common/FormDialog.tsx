import { useState } from 'react'
import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

interface FormDialogProps {
  trigger: ReactNode
  title: string
  text?: string
  children: (close: () => void) => ReactNode // the form
}

// A form in a window. The form is new every time it opens.
export function FormDialog({ trigger, title, text, children }: FormDialogProps) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        {...(text ? {} : { 'aria-describedby': undefined })}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-xl"
      >
        <DialogHeader>
          <DialogTitle className="pr-10 text-2xl font-bold">{title}</DialogTitle>
          {text && <DialogDescription className="text-base">{text}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  )
}
