import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import Overlay from "./Overlay"
import { useAuthStore } from "../store/authStore"

// "Șterge contul" at the bottom of the dashboard's profile tab. Asks for the
// password again before deleting; what deleting does is explained in
// perform-hub-backend-main/utils/deleteAccount.js.
const DeleteAccount = ({ isPerformer }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { deleteAccount } = useAuthStore()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const close = () => {
    if (busy) return
    setOpen(false)
    setPassword("")
    setError("")
  }

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === "Escape" && close()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const confirm = async (event) => {
    event.preventDefault()
    setError("")
    setBusy(true)
    const result = await deleteAccount(password)
    setBusy(false)
    if (result.ok) navigate("/account-deleted", { replace: true })
    else setError(result.error)
  }

  const whatGoes = isPerformer
    ? t("profilul public, fotografiile și videoclipurile de pe el, zilele libere și datele tale de contact")
    : t("numele și datele tale de contact, inclusiv din cererile de rezervare trimise")

  return (
    <section aria-labelledby="delete-account-title" className="mt-10 rounded-[var(--radius)] border border-red-200 p-6">
      <h3 id="delete-account-title" className="text-lg font-semibold text-red-700">
        {t("Șterge contul")}
      </h3>
      <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
        {t(
          "Ștergem contul și datele lui personale: {{what}}. Cererile care încă așteaptă un răspuns sunt retrase, iar cealaltă parte este anunțată. Ștergerea nu poate fi anulată.",
          { what: whatGoes },
        )}
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-outline mt-4 h-11 border-red-300 text-red-700 hover:border-red-600 hover:text-red-700"
      >
        {t("Șterge contul…")}
      </button>

      {open && (
        <Overlay>
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={close}>
            <form
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-account-confirm-title"
              onSubmit={confirm}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
              noValidate
            >
              <h2 id="delete-account-confirm-title" className="text-xl font-semibold">
                {t("Ștergi contul definitiv?")}
              </h2>
              <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
                {t("Dispar {{what}}. Dacă ai rezervări confirmate care urmează, anulează-le întâi din Rezervări.", { what: whatGoes })}
              </p>
              <label htmlFor="delete-account-password" className="mt-5 block text-sm font-medium">
                {t("Scrie parola ca să confirmi")}
              </label>
              <input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input mt-2"
                autoFocus
              />
              {error && (
                <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={close} disabled={busy} className="btn-outline h-11">
                  {t("Anulează")}
                </button>
                <button
                  type="submit"
                  disabled={busy || !password}
                  className="inline-flex h-11 items-center justify-center rounded-[calc(var(--radius)-0.25rem)] bg-red-600 px-4 font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  {busy ? t("Se șterge…") : t("Șterge definitiv")}
                </button>
              </div>
            </form>
          </div>
        </Overlay>
      )}
    </section>
  )
}

export default DeleteAccount
