import { useEffect } from "react"
import { Link } from "react-router-dom"
import AuthCard from "../components/AuthCard"
import { useAuthStore } from "../store/authStore"
import { usePageMeta } from "../hooks/usePageMeta"

// Shown after deleting an account. The login on this browser is cleared
// here, once the dashboard is gone (it would otherwise send people to login).
const AccountDeleted = () => {
  usePageMeta({ title: "Contul a fost șters", noindex: true })
  const { clearSession } = useAuthStore()

  useEffect(() => {
    clearSession()
  }, [clearSession])

  return (
    <AuthCard title="Contul tău a fost șters">
      <div className="space-y-4 text-center">
        <p>Contul și datele lui personale au fost șterse. Îți mulțumim că ai folosit SunăBine.</p>
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Dacă te răzgândești, îți poți face oricând un cont nou.</p>
        <Link to="/" className="btn-primary link-plain h-11 w-full">
          Înapoi la pagina principală
        </Link>
      </div>
    </AuthCard>
  )
}

export default AccountDeleted
