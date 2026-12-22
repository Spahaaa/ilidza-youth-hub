import { CalendarClock } from 'lucide-react'
import { Link } from 'react-router'
import { FormDialog } from '@/components/common/FormDialog'
import { ReportButton } from '@/components/common/ReportButton'
import { CategoryIcon } from '@/components/help/CategoryIcon'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import { categoryLabel } from '@/lib/labels'
import { loginPath } from '@/lib/loginPath'
import type { SkillOffer } from '@/types'
import { AskForm } from './AskForm'

export function SkillCard({ skill }: { skill: SkillOffer }) {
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
