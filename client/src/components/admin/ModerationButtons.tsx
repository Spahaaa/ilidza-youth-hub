import { toast } from 'sonner'
import { SubmitButton } from '@/components/common/SubmitButton'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { NoteDialog } from './NoteDialog'

// Approve, reject and close work the same for both. Only the address and the texts differ.
const kinds = {
  request: {
    approve: api.admin.approveHelp,
    reject: api.admin.rejectHelp,
    close: api.admin.closeHelp,
    texts: {
      approved: 'admin.approved',
      rejectTitle: 'admin.rejectTitle',
      rejected: 'admin.rejected',
      closeTitle: 'admin.closeTitle',
      closed: 'admin.closed',
      noteHint: 'admin.noteHint',
    },
  },
  initiative: {
    approve: api.admin.approveInitiative,
    reject: api.admin.rejectInitiative,
    close: api.admin.closeInitiative,
    texts: {
      approved: 'actions.approved',
      rejectTitle: 'actions.rejectTitle',
      rejected: 'actions.rejected',
      closeTitle: 'actions.closeTitle',
      closed: 'actions.closed',
      noteHint: 'actions.noteHint',
    },
  },
  skill: {
    approve: (id: number) => api.admin.approvePost('skills', id),
    reject: (id: number, note: string) => api.admin.rejectPost('skills', id, note),
    close: (id: number, note: string) => api.admin.closePost('skills', id, note),
    texts: {
      approved: 'posts.approved',
      rejectTitle: 'posts.rejectTitle',
      rejected: 'posts.rejected',
      closeTitle: 'posts.takeDownTitle',
      closed: 'posts.takenDown',
      noteHint: 'posts.noteHint',
    },
  },
  idea: {
    approve: (id: number) => api.admin.approvePost('ideas', id),
    reject: (id: number, note: string) => api.admin.rejectPost('ideas', id, note),
    close: (id: number, note: string) => api.admin.closePost('ideas', id, note),
    texts: {
      approved: 'posts.approved',
      rejectTitle: 'posts.rejectTitle',
      rejected: 'posts.rejected',
      closeTitle: 'posts.takeDownTitle',
      closed: 'posts.takenDown',
      noteHint: 'posts.noteHint',
    },
  },
} as const

interface ModerationButtonProps {
  kind: keyof typeof kinds
  id: number
  about?: string // the title, if the button isn't on the page of that request or action
  onChanged: () => Promise<void>
}

export function ApproveButton({ kind, id, about, onChanged, className }: ModerationButtonProps & { className?: string }) {
  const { t } = useI18n()
  const { approve, texts } = kinds[kind]
  const mutation = useMutation(
    async () => {
      await approve(id)
    },
    () => {
      toast.success(<Trans k={texts.approved} />)
      return onChanged()
    },
    onChanged,
  )
  return (
    <SubmitButton
      type="button"
      className={className}
      aria-label={about && `${t('admin.approve')}: ${about}`}
      pending={mutation.pending}
      onClick={() => void mutation.run()}
    >
      {t('admin.approve')}
    </SubmitButton>
  )
}

export function RejectButton({ kind, id, about, onChanged }: ModerationButtonProps) {
  const { t } = useI18n()
  const { reject, texts } = kinds[kind]
  return (
    <NoteDialog
      label={t('admin.reject')}
      title={t(texts.rejectTitle)}
      about={about}
      hint={t(texts.noteHint)}
      action={(note) => reject(id, note)}
      onDone={() => {
        toast.success(<Trans k={texts.rejected} />)
        return onChanged()
      }}
      onOutdated={onChanged}
    />
  )
}

export function CloseButton({ kind, id, about, onChanged, label }: ModerationButtonProps & { label: string }) {
  const { t } = useI18n()
  const { close, texts } = kinds[kind]
  return (
    <NoteDialog
      label={label}
      title={t(texts.closeTitle)}
      about={about}
      hint={t(texts.noteHint)}
      action={(note) => close(id, note)}
      onDone={() => {
        toast.success(<Trans k={texts.closed} />)
        return onChanged()
      }}
      onOutdated={onChanged}
    />
  )
}
