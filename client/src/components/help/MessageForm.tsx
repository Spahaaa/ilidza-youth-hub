import { SendHorizontal } from 'lucide-react'
import { useState } from 'react'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Textarea } from '@/components/ui/textarea'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'

interface MessageFormProps {
  requestId: number
  onSent: () => Promise<void>
  onOutdated: () => Promise<void>
}

export function MessageForm({ requestId, onSent, onOutdated }: MessageFormProps) {
  const { t } = useI18n()
  const [body, setBody] = useState('')
  const send = useMutation(
    api.help.sendMessage,
    () => {
      setBody('')
      // The server's answer is only our own message. Asking for everything new also brings
      // a message that the other person sent a moment earlier, in the right order.
      void onSent()
    },
    onOutdated,
  )

  function submit() {
    if (body.trim()) void send.run(requestId, body)
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <FormField name="body" label={t('chat.message')} hint={t('chat.hint')} error={send.fields.body}>
        {(control) => (
          <div className="flex items-end gap-3">
            <Textarea
              {...control}
              rows={1}
              className="max-h-40 min-h-11 resize-none"
              value={body}
              readOnly={send.pending}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                event.preventDefault()
                submit()
              }}
            />
            <SubmitButton className="h-11" pending={send.pending} disabled={!body.trim()}>
              {!send.pending && <SendHorizontal aria-hidden />}
              {t('chat.send')}
            </SubmitButton>
          </div>
        )}
      </FormField>
    </form>
  )
}
