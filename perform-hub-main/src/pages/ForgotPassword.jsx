import { useState } from "react"
import { Trans, useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router-dom"
import AuthCard from "../components/AuthCard"
import { useAuthStore } from "../store/authStore"
import { usePageMeta } from "../hooks/usePageMeta"

// "Ai uitat parola?": asks for the email and sends a link to choose a new
// password. The page says the same thing whether or not the email has an
// account, like the server, so it can't be used to check who is registered.
const ForgotPassword = () => {
  const { t } = useTranslation()
  usePageMeta({ title: t("Ai uitat parola?"), noindex: true })
  const location = useLocation()
  const { requestPasswordReset } = useAuthStore()
  const [email, setEmail] = useState(location.state?.email || "")
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState(null)
  const [error, setError] = useState("")

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError("")
    setSending(true)
    const result = await requestPasswordReset(email.trim())
    setSending(false)
    if (result.ok) setSentTo(email.trim())
    else setError(result.error)
  }

  if (sentTo) {
    return (
      <AuthCard title={t("Verifică-ți emailul")}>
        <div className="space-y-4 text-center">
          <p>
            <Trans
              i18nKey="Dacă există un cont cu adresa <email/>, ți-am trimis un link ca să-ți alegi o parolă nouă."
              components={{ email: <strong className="[overflow-wrap:anywhere]">{sentTo}</strong> }}
            />
          </p>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            {t("Linkul este valabil o oră. Nu-l găsești? Uită-te și în dosarul Spam.")}
          </p>
          <div className="grid gap-2 pt-2">
            <Link to="/login" className="btn-primary link-plain h-11">
              {t("Înapoi la autentificare")}
            </Link>
            <button type="button" onClick={() => setSentTo(null)} className="btn-outline h-11">
              {t("Trimite din nou")}
            </button>
          </div>
        </div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t("Ai uitat parola?")} subtitle={t("Scrie emailul contului și îți trimitem un link pentru o parolă nouă.")}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="space-y-2">
          <label htmlFor="reset-email" className="block text-sm font-medium">
            {t("Adresa de email")}
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
            placeholder={t("nume@exemplu.md")}
          />
        </div>
        <button type="submit" disabled={sending || !email.trim()} className="btn-primary h-11 w-full">
          {sending ? t("Se trimite…") : t("Trimite linkul")}
        </button>
        <p className="text-center text-sm">
          <Link to="/login">{t("Înapoi la autentificare")}</Link>
        </p>
      </form>
    </AuthCard>
  )
}

export default ForgotPassword
