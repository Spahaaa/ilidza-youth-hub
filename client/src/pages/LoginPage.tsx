import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import { useFocusFirstError } from '@/hooks/useFocusFirstError'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { DEMO_MODE } from '@/lib/constants'
import { safeNext } from '@/lib/loginPath'
import type { FieldErrors } from '@/types'

const DEMO_PASSWORD = 'Demo1234!'
const DEMO_EMAILS = ['amina', 'dino', 'emir', 'lejla', 'sara', 'admin'].map((name) => `${name}@demo.test`)

export function LoginPage() {
  const { t } = useI18n()
  const { user, loading, login } = useAuth()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emptyFields, setEmptyFields] = useState<FieldErrors>({})
  useFocusFirstError(emptyFields)

  const submit = useMutation(login, (loggedIn) => {
    const name = loggedIn.name.split(' ')[0]
    toast.success(<Trans k="auth.welcome" params={{ name }} />)
  })

  // Covers both cases: just logged in, or opened this page while already logged in.
  if (user) return <Navigate to={safeNext(searchParams.get('next'))} replace />

  function handleSubmit() {
    // The server answers an empty password with "wrong email or password", so check it here.
    const empty: FieldErrors = {}
    if (!email.trim()) empty.email = { rule: 'required', params: {} }
    if (!password) empty.password = { rule: 'required', params: {} }
    setEmptyFields(empty)
    if (Object.keys(empty).length === 0) void submit.run({ email, password })
  }

  const errors = { ...submit.fields, ...emptyFields }

  return (
    <AuthLayout tabTitle={t('nav.login')} title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          handleSubmit()
        }}
      >
        <FormField name="email" label={t('auth.email')} error={errors.email}>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          )}
        </FormField>
        <FormField name="password" label={t('auth.password')} error={errors.password}>
          {(control) => (
            <Input
              {...control}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </FormField>
        <SubmitButton size="lg" className="w-full" pending={submit.pending || loading}>
          {t('auth.loginButton')}
        </SubmitButton>
      </form>

      <p className="mt-6 text-muted-foreground">
        {t('auth.noAccount')}{' '}
        <Link
          to={{ pathname: '/register', search: searchParams.toString() }}
          className="font-semibold text-primary underline underline-offset-4"
        >
          {t('auth.registerButton')}
        </Link>
      </p>

      {DEMO_MODE && (
        <section className="mt-8 rounded-2xl border border-accent bg-accent/10 p-5">
          <h2 className="text-base">{t('auth.demoTitle')}</h2>
          <p className="mt-1 text-sm">{t('auth.demoText', { password: DEMO_PASSWORD })}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {DEMO_EMAILS.map((demoEmail) => (
              <button
                key={demoEmail}
                type="button"
                onClick={() => {
                  setEmail(demoEmail)
                  setPassword(DEMO_PASSWORD)
                  setEmptyFields({})
                }}
                className="h-10 rounded-full border border-foreground/20 bg-card px-4 text-sm font-medium transition-colors outline-none hover:border-foreground/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {demoEmail}
              </button>
            ))}
          </div>
        </section>
      )}
    </AuthLayout>
  )
}
