import { CircleAlert, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, useRegisterMutation } from '../api/api'
import { getErrorMessage } from '../api/client'
import { useAppDispatch } from '../app/hooks'
import { setSession } from '../features/authSlice'
import { AuthShell } from '../components/AuthShell'
import { Button } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RegisterPage() {
  const dispatch = useAppDispatch()
  const [register, { isLoading }] = useRegisterMutation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = email.trim()
    if (!EMAIL_RE.test(trimmed)) {
      setError('Adresse e-mail invalide.')
      return
    }
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    setError(null)
    try {
      const user = await register({ email: trimmed, password }).unwrap()
      dispatch(api.util.resetApiState())
      dispatch(setSession(user))
    } catch (err) {
      setError(getErrorMessage(err, 'Inscription impossible.'))
    }
  }

  return (
    <AuthShell>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {error ? (
          <div className="flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <TextField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          leadingIcon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <TextField
          label="Mot de passe"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="8 caractères minimum"
          leadingIcon={<Lock className="h-4 w-4" />}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="text-ink-muted transition-colors hover:text-ink"
              aria-label={
                showPassword
                  ? 'Masquer le mot de passe'
                  : 'Afficher le mot de passe'
              }
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />

        <TextField
          label="Confirmer le mot de passe"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Retapez le mot de passe"
          leadingIcon={<Lock className="h-4 w-4" />}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />

        <Button type="submit" fullWidth loading={isLoading} className="mt-1">
          Créer mon compte
        </Button>

        <p className="text-center text-sm text-ink-secondary">
          Déjà un compte ?{' '}
          <Link to="/login" className="font-bold text-primary hover:underline">
            Se connecter
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
