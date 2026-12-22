import { CalendarClock, HandHeart } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { FilterSelect } from '@/components/common/FilterSelect'
import { FormDialog } from '@/components/common/FormDialog'
import { LoadingState } from '@/components/common/LoadingState'
import { MyPosts } from '@/components/common/MyPosts'
import { PageHeader } from '@/components/common/PageHeader'
import { ReportButton } from '@/components/common/ReportButton'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextFields'
import { AnonymousField } from '@/components/help/AnonymousField'
import { CategoryIcon } from '@/components/help/CategoryIcon'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { CATEGORIES, categoryLabel } from '@/lib/labels'
import { loginPath } from '@/lib/loginPath'
import type { Category, SkillOffer } from '@/types'

// "I can help with...": volunteers who can be asked directly. Public.
export function VolunteersPage() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [category, setCategory] = useState<Category | 'all'>('all')
  const { data, error, reload } = useFetch(async () => {
    const [skills, mine] = await Promise.all([api.skills.list(), user ? api.skills.list('mine') : { items: [] }])
    return { skills: skills.items, mine: mine.items }
  }, [user?.id])

  const offerButton = user ? (
    <FormDialog trigger={<Button size="lg">{t('skills.new')}</Button>} title={t('skills.newTitle')} text={t('skills.newText')}>
      {(close) => (
        <SkillForm
          onSaved={() => {
            close()
            return reload()
          }}
        />
      )}
    </FormDialog>
  ) : (
    <Button asChild size="lg">
      <Link to={loginPath('/volunteers')}>{t('skills.new')}</Link>
    </Button>
  )
  const shown = data?.skills.filter((skill) => category === 'all' || skill.category === category) ?? []

  return (
    <PageShell title={t('nav.volunteers')}>
      <PageHeader title={t('nav.volunteers')} subtitle={t('skills.subtitle')} action={offerButton} />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <>
          <MyPosts title={t('skills.mine')} posts={data.mine} close={api.skills.close} onChanged={reload} />
          <div className="mb-8 max-w-xs">
            <FilterSelect
              id="skill-category"
              label={t('help.category')}
              value={category}
              onChange={(value) => setCategory(value as Category | 'all')}
              options={[
                { value: 'all', text: t('help.allCategories') },
                ...CATEGORIES.map((value) => ({ value, text: t(categoryLabel(value)) })),
              ]}
            />
          </div>
          {shown.length === 0 ? (
            <EmptyState icon={HandHeart} title={t('skills.emptyTitle')} text={t('skills.emptyText')} />
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {shown.map((skill) => (
                <li key={skill.id}>
                  <SkillCard skill={skill} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageShell>
  )
}

function SkillCard({ skill }: { skill: SkillOffer }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { user } = useAuth()
  const name = skill.user.displayName
  return (
    <article className="flex h-full flex-col rounded-2xl border bg-card p-5 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-medium text-primary">
        <CategoryIcon category={skill.category} className="size-5" />
        {t(categoryLabel(skill.category))}
      </p>
      <h2 className="mt-3 text-2xl leading-tight wrap-anywhere">{d(skill.title)}</h2>
      <p className="mt-1 text-sm font-semibold wrap-anywhere">{name}</p>
      <p className="mt-3 whitespace-pre-wrap wrap-anywhere">{d(skill.description)}</p>
      <p className="mt-3 mb-5 flex items-center gap-2 text-sm wrap-anywhere text-muted-foreground">
        <CalendarClock aria-hidden className="size-4 shrink-0" />
        {d(skill.availability)}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        {skill.isMine ? (
          <p className="text-sm font-medium text-muted-foreground">{t('skills.yours')}</p>
        ) : user ? (
          <FormDialog trigger={<Button>{t('skills.ask', { name })}</Button>} title={t('skills.ask', { name })} text={t('skills.askText')}>
            {() => <AskForm skill={skill} />}
          </FormDialog>
        ) : (
          <Button asChild>
            <Link to={loginPath('/volunteers')}>{t('skills.ask', { name })}</Link>
          </Button>
        )}
        {!skill.isMine && <ReportButton kind="skill" id={skill.id} about={d(skill.title)} />}
      </div>
    </article>
  )
}

function SkillForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useI18n()
  const [form, setForm] = useState({ title: '', category: 'tutoring' as Category, description: '', availability: '' })
  const submit = useMutation(api.skills.create, () => {
    toast.success(<Trans k="posts.sent" />)
    return onSaved()
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(form)
      }}
    >
      <TextField
        name="title"
        label={t('skills.title')}
        hint={t('skills.titleHint')}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
        errors={submit.fields}
      />
      <FilterSelect
        id="category"
        label={t('help.category')}
        value={form.category}
        onChange={(category) => setForm({ ...form, category: category as Category })}
        options={CATEGORIES.map((value) => ({ value, text: t(categoryLabel(value)) }))}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        hint={t('skills.descriptionHint')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={submit.fields}
      />
      <TextField
        name="availability"
        label={t('skills.availability')}
        hint={t('skills.availabilityHint')}
        value={form.availability}
        onChange={(availability) => setForm({ ...form, availability })}
        errors={submit.fields}
      />
      <SubmitButton pending={submit.pending}>{t('posts.submit')}</SubmitButton>
    </form>
  )
}

// Becomes a normal help request, with this volunteer already chosen.
function AskForm({ skill }: { skill: SkillOffer }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', isAnonymous: false })
  const submit = useMutation(api.skills.ask, (request) => {
    toast.success(<Trans k="help.sent" />)
    void navigate(`/help/${request.id}`)
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(skill.id, form)
      }}
    >
      <TextField
        name="title"
        label={t('help.title')}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
        errors={submit.fields}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        hint={t('help.descriptionHint')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={submit.fields}
      />
      <AnonymousField checked={form.isAnonymous} onChange={(isAnonymous) => setForm({ ...form, isAnonymous })} />
      <SubmitButton pending={submit.pending}>{t('help.submit')}</SubmitButton>
    </form>
  )
}
