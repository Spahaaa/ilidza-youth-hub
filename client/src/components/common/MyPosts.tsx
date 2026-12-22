import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { StatusBadge } from '@/components/common/StatusBadge'
import { SubmitButton } from '@/components/common/SubmitButton'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import type { Post } from '@/types'

interface MyPostsProps {
  title: string
  posts: Post[]
  close: (id: number) => Promise<unknown>
  onChanged: () => Promise<unknown>
}

// My own skill offers or ideas: what an administrator decided, and a button to take them down
export function MyPosts({ title, posts, close, onChanged }: MyPostsProps): ReactNode {
  const { t } = useI18n()
  const d = useDemoText()
  const remove = useMutation(
    close,
    () => {
      toast.success(<Trans k="posts.removed" />)
      return onChanged()
    },
    onChanged,
  )
  if (posts.length === 0) return null
  return (
    <section className="mb-10 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 className="text-xl">{title}</h2>
      <ul className="mt-2 divide-y">
        {posts.map((post) => (
          <li key={post.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold wrap-anywhere">{d(post.title)}</p>
              {post.adminNote && <p className="text-sm wrap-anywhere text-muted-foreground">{d(post.adminNote)}</p>}
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge kind="post" status={post.status} />
              {post.status !== 'rejected' && (
                <ConfirmDialog
                  trigger={
                    <SubmitButton
                      type="button"
                      variant="outline"
                      pending={remove.pending}
                      aria-label={`${t('posts.remove')}: ${d(post.title)}`}
                    >
                      {t('posts.remove')}
                    </SubmitButton>
                  }
                  title={t('posts.removeTitle')}
                  description={d(post.title)}
                  confirmLabel={t('posts.remove')}
                  destructive
                  onConfirm={() => void remove.run(post.id)}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
