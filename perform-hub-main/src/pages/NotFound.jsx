import { Link } from "react-router-dom"
import AuthCard from "../components/AuthCard"
import { usePageMeta } from "../hooks/usePageMeta"

// Any address that isn't a page: say so (instead of a blank screen) and keep
// it out of search results
const NotFound = () => {
  usePageMeta({ title: "Pagina nu a fost găsită", noindex: true })
  return (
    <AuthCard title="Pagina nu a fost găsită">
      <div className="space-y-4 text-center">
        <p>Adresa aceasta nu duce nicăieri. Poate linkul e greșit sau pagina a fost ștearsă.</p>
        <div className="grid gap-2">
          <Link to="/browse" className="btn-primary link-plain h-11">
            Vezi artiștii
          </Link>
          <Link to="/" className="btn-outline link-plain h-11">
            Pagina principală
          </Link>
        </div>
      </div>
    </AuthCard>
  )
}

export default NotFound
