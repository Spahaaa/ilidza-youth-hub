import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { safeNext } from '@/lib/loginPath'

export function RegisterPage() {
  const { t } = useI18n()
  const { user, loading, register } = useAuth()
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  const submit = useMutation(register, (registered) => {
    const name = registered.name.split(' ')[0]
    toast.success(<Trans k="auth.welcome" params={{ name }} />)
  })

  if (user) return <Navigate to={safeNext(searchParams.get('next'))} replace />

  return (
    <AuthLayout
      tabTitle={t('nav.register')}
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
    >
      {/* The server checks every field, so the rules are written in only one place. */}
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          void submit.run(form)
        }}
      >
        <FormField name="name" label={t('auth.name')} hint={t('auth.nameHint')} error={submit.fields.name}>
          {(control) => (
            <Input
              {...control}
              autoComplete="name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          )}
        </FormField>
        <FormField name="email" label={t('auth.email')} hint={t('auth.emailHint')} error={submit.fields.email}>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          )}
        </FormField>
        <FormField
          name="password"
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          error={submit.fields.password}
        >
          {(control) => (
            <Input
              {...control}
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          )}
        </FormField>
        <SubmitButton size="lg" className="w-full" pending={submit.pending || loading}>
          {t('auth.registerButton')}
        </SubmitButton>
      </form>

      <p className="mt-6 text-muted-foreground">
        {t('auth.haveAccount')}{' '}
        <Link
          to={{ pathname: '/login', search: searchParams.toString() }}
          className="font-semibold text-primary underline underline-offset-4"
        >
          {t('auth.loginButton')}
        </Link>
      </p>
    </AuthLayout>
  )
}
