import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { usePerformerStore } from "../store/performerStore"
import PerformerCard from "../components/PerformerCard"
import SearchBar from "../components/SearchBar"
import { cityChoices } from "../utils/performers"
import { usePageMeta } from "../hooks/usePageMeta"
import { tKey } from "../i18n"

const STEPS = [
  {
    title: tKey("Descoperă artiști"),
    text: tKey("Caută după gen, oraș sau dată: muzicieni, trupe, DJ și formații pentru orice eveniment."),
  },
  {
    title: tKey("Verifică când sunt liberi"),
    text: tKey("Fiecare profil arată zilele și orele în care artistul este disponibil."),
  },
  {
    title: tKey("Trimite o cerere"),
    text: tKey("Alegi data și ora, iar artistul confirmă rezervarea. Datele lui de contact apar după confirmare."),
  },
]

const HomePage = () => {
  const { t } = useTranslation()
  usePageMeta({ path: "/" })
  // Six recommended artists, chosen by the server (changes daily; see
  // perform-hub-backend-main/utils/ranking.js), and the search bar's choices
  const { featured, featuredLoaded, fetchFeatured, filterOptions, fetchFilterOptions } = usePerformerStore()

  useEffect(() => {
    fetchFeatured()
    fetchFilterOptions()
  }, [fetchFeatured, fetchFilterOptions])

  return (
    <div>
      {/* Hero: photo with a dark gradient for readable text, headline and search */}
      <section className="relative isolate overflow-hidden bg-slate-900">
        <picture>
          {/* Sized WebP versions (23–87 KB); the browser picks the width that fits the screen */}
          <source
            type="image/webp"
            srcSet="/hero-768.webp 768w, /hero-1280.webp 1280w, /hero-1920.webp 1920w"
            sizes="100vw"
          />
          <img
            src="/hero-1280.jpg"
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover"
            width="1920"
            height="1436"
            // Lowercase on purpose: React 18 passes it to the browser as-is
            // (load the hero first); the camelCase form only works in React 19
            // eslint-disable-next-line react/no-unknown-property
            fetchpriority="high"
          />
        </picture>
        {/* Brand-red tint over the photo, plus a light dark fade on the left so the
            white headline and the search bar stay easy to read */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--secondary))] opacity-70 mix-blend-multiply" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/15 to-transparent" />

        <div className="page-container py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-white/70">{t("Muzică live pentru evenimente")}</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t("Găsește artistul potrivit pentru evenimentul tău")}
            </h1>
            <p className="mt-5 text-lg text-white/85">
              {t("Muzicieni, trupe și DJ din Moldova. Vezi când sunt liberi și trimite o cerere de rezervare în câteva minute.")}
            </p>
          </div>

          <div className="mt-10 max-w-4xl">
            <SearchBar genres={filterOptions.genres} cities={cityChoices(filterOptions.cities)} />
          </div>
        </div>
      </section>

      {/* Featured performers */}
      <section className="section">
        <div className="page-container">
          <div className="section-header flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="section-title">{t("Artiști recomandați")}</h2>
              <p className="section-subtitle">{t("Câțiva dintre artiștii care cântă pe SunăBine")}</p>
            </div>
            <Link to="/browse" className="text-sm font-semibold">
              {t("Vezi toți artiștii")} →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {!featuredLoaded && featured.length === 0
              ? // Placeholder cards with the same shape, so the page doesn't jump when data arrives
                [0, 1, 2].map((i) => (
                  <div key={i} className="overflow-hidden rounded-[var(--radius)] border" aria-hidden="true">
                    <div className="aspect-[4/3] animate-pulse bg-[hsl(var(--muted))]" />
                    <div className="space-y-3 p-5">
                      <div className="h-5 w-2/3 animate-pulse rounded bg-[hsl(var(--muted))]" />
                      <div className="h-4 w-1/3 animate-pulse rounded bg-[hsl(var(--muted))]" />
                    </div>
                  </div>
                ))
              : featured.map((performer) => <PerformerCard key={performer._id} performer={performer} />)}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section bg-[hsl(var(--muted))]">
        <div className="page-container">
          <div className="section-header">
            <h2 className="section-title">{t("Cum funcționează")}</h2>
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary))]/10 font-bold text-[hsl(var(--primary))]">
                  {index + 1}
                </span>
                {/* context "step": Russian needs a different form than the same words on buttons */}
                <h3 className="mt-4 text-lg font-semibold">{t(step.title, { context: "step" })}</h3>
                <p className="mt-2 text-[hsl(var(--muted-foreground))]">{t(step.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* For performers: the other side of the marketplace */}
      <section className="section">
        <div className="page-container">
          <div className="flex flex-col items-start gap-6 rounded-2xl bg-slate-900 px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{t("Ești artist sau trupă?")}</h2>
              <p className="mt-2 text-white/75">
                {t("Creează-ți profilul gratuit, publică datele în care ești liber și primește cereri de rezervare.")}
              </p>
            </div>
            <Link to="/register" className="btn-primary btn-lg flex-none">
              {t("Creează profil de artist")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage
