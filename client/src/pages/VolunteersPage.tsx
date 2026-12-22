import { HandHeart } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { FilterSelect } from '@/components/common/FilterSelect'
import { FormDialog } from '@/components/common/FormDialog'
import { LoadingState } from '@/components/common/LoadingState'
import { MyPosts } from '@/components/common/MyPosts'
import { PageHeader } from '@/components/common/PageHeader'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { CATEGORIES, categoryLabel } from '@/lib/labels'
import { loginPath } from '@/lib/loginPath'
import type { Category } from '@/types'
import { SkillCard } from '@/components/volunteers/SkillCard'
import { SkillForm } from '@/components/volunteers/SkillForm'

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
