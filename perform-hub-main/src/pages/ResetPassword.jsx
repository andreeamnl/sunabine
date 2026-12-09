import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate } from "react-router-dom"
import AuthCard from "../components/AuthCard"
import { useAuthStore } from "../store/authStore"
import { usePageMeta } from "../hooks/usePageMeta"

const MIN_LENGTH = 8 // same as the server

// Opened from the reset email: /reset-password#token=…
// The token is read once and removed from the address bar, so it doesn't stay
// in the browser history or get copied along with the address.
const ResetPassword = () => {
  const { t } = useTranslation()
  usePageMeta({ title: t("Alege o parolă nouă"), noindex: true })
  const location = useLocation()
  const navigate = useNavigate()
  const { resetPassword, logout, isAuthenticated } = useAuthStore()
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get("token") || "")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [linkInvalid, setLinkInvalid] = useState(!/^[a-f\d]{64}$/.test(token))
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (location.hash) navigate(location.pathname, { replace: true })
  }, [location.hash, location.pathname, navigate])

  const tooShort = password.length > 0 && password.length < MIN_LENGTH
  const mismatch = confirm.length > 0 && confirm !== password

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (password.length < MIN_LENGTH || password !== confirm) return
    setError("")
    setSaving(true)
    const result = await resetPassword(token, password)
    setSaving(false)
    if (result.ok) {
      // Every earlier login stopped working; sign this browser out too
      if (isAuthenticated || localStorage.getItem("token")) await logout()
      setDone(true)
    } else if (result.linkInvalid) {
      setLinkInvalid(true)
    } else {
      setError(result.error)
    }
  }

  if (done) {
    return (
      <AuthCard title={t("Parola a fost schimbată")}>
        <div className="space-y-4 text-center">
          <p>
            {t("Te poți conecta acum cu parola nouă. Din motive de siguranță, te-am deconectat de pe celelalte dispozitive.")}
          </p>
          <Link to="/login" className="btn-primary link-plain h-11 w-full">
            {t("Intră în cont")}
          </Link>
        </div>
      </AuthCard>
    )
  }

  if (linkInvalid) {
    return (
      <AuthCard title={t("Linkul nu mai este valabil")}>
        <div className="space-y-4 text-center">
          <p>
            {t("Linkurile pentru parolă nouă funcționează o singură dată și doar o oră. Cere unul nou, durează un minut.")}
          </p>
          <Link to="/forgot-password" className="btn-primary link-plain h-11 w-full">
            {t("Cere un link nou")}
          </Link>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t("Alege o parolă nouă")} subtitle={t("Cel puțin {{min}} caractere.", { min: MIN_LENGTH })}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="space-y-2">
          <label htmlFor="new-password" className="block text-sm font-medium">
            {t("Parola nouă")}
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={MIN_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={tooShort}
              aria-describedby={tooShort ? "new-password-error" : undefined}
              className={`input pr-20 ${tooShort ? "border-red-500" : ""}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              className="link-plain absolute inset-y-0 right-0 px-3 text-sm font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
            >
              {showPassword ? t("Ascunde") : t("Arată")}
            </button>
          </div>
          {tooShort && (
            <p id="new-password-error" className="text-sm text-red-600">
              {t("Parola trebuie să aibă cel puțin {{min}} caractere.", { min: MIN_LENGTH })}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <label htmlFor="confirm-password" className="block text-sm font-medium">
            {t("Repetă parola")}
          </label>
          <input
            id="confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={mismatch}
            aria-describedby={mismatch ? "confirm-password-error" : undefined}
            className={`input ${mismatch ? "border-red-500" : ""}`}
          />
          {mismatch && (
            <p id="confirm-password-error" className="text-sm text-red-600">
              {t("Parolele nu coincid.")}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving || password.length < MIN_LENGTH || password !== confirm}
          className="btn-primary h-11 w-full"
        >
          {saving ? t("Se salvează…") : t("Salvează parola")}
        </button>
      </form>
    </AuthCard>
  )
}

export default ResetPassword
