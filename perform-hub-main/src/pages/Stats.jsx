import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import axios from "axios"
import { eventTypeLabel, genreLabel } from "../utils/labels"
import { countLabel } from "../utils/text"
import { usePageMeta } from "../hooks/usePageMeta"

// "Cifrele SunăBine": the private page with the numbers an accelerator asks
// about. Only accounts in the backend's ADMIN_EMAILS can load the data.
// Charts follow one look: a single blue for data, thin columns with rounded
// tops, hairline gridlines, numbers in text colors, a table view for each.

const API_URL = import.meta.env.VITE_API_URL
const BAR = "#2a78d6" // data color, checked for contrast on white
const BAR_HOVER = "#5598e7"
const GRID = "#e5e7eb"

const number = new Intl.NumberFormat("ro-RO")
const percent = new Intl.NumberFormat("ro-RO", { style: "percent", maximumFractionDigits: 0 })
const weekLabel = (isoDate) =>
  new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  )
const longDay = (isoDate) =>
  new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${isoDate}T12:00:00Z`),
  )

function formatDuration(hours) {
  if (hours === null || hours === undefined) return "—"
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`
  if (hours < 48) return `${number.format(Math.round(hours * 10) / 10)} h`
  return `${number.format(Math.round(hours / 24))} zile`
}

// A clean top for an axis: 1, 2 or 5 × 10^n, at least `max`
function niceTop(max) {
  if (max <= 4) return Math.max(2, Math.ceil(max / 2) * 2)
  const power = 10 ** Math.floor(Math.log10(max))
  return [1, 2, 5, 10].map((m) => m * power).find((value) => value >= max)
}

// Translates labels (stored in English) and merges rows that end up with the
// same Romanian label, e.g. "Wedding" and an older "Nuntă"; largest first
const translated = (rows, translate) => {
  const merged = new Map()
  for (const row of rows) {
    const label = translate(row.label)
    merged.set(label, (merged.get(label) || 0) + row.count)
  }
  return [...merged].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count)
}

// ---------- Pieces ----------

const Card = ({ title, subtitle, action, children }) => (
  <section className="rounded-[var(--radius)] border bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-[hsl(var(--muted-foreground))]">{subtitle}</p>}
      </div>
      {action}
    </div>
    <div className="mt-4">{children}</div>
  </section>
)

// Label, big number, and what changed this week
const StatTile = ({ label, value, note, change }) => (
  <div className="rounded-[var(--radius)] border bg-white p-4 shadow-sm">
    <p className="text-sm text-[hsl(var(--muted-foreground))]">{label}</p>
    <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
    {change !== undefined && (
      <p className={`mt-1 text-sm font-medium ${change > 0 ? "text-[#006300]" : "text-[hsl(var(--muted-foreground))]"}`}>
        {change > 0 ? `↑ ${number.format(change)} săptămâna aceasta` : "nimic nou săptămâna aceasta"}
      </p>
    )}
    {note && <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{note}</p>}
  </div>
)

const TableToggle = ({ shown, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={shown}
    className="link-plain flex-none text-sm font-medium text-[hsl(var(--primary))]"
  >
    {shown ? "Arată graficul" : "Arată tabelul"}
  </button>
)

const DataTable = ({ head, rows }) => (
  <table className="w-full text-sm">
    <thead>
      <tr className="border-b text-left text-[hsl(var(--muted-foreground))]">
        {head.map((cell, i) => (
          <th key={cell} className={`py-2 font-medium ${i ? "text-right" : ""}`}>
            {cell}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="tabular-nums">
      {rows.map((row) => (
        <tr key={row[0]} className="border-b last:border-0">
          {row.map((cell, i) => (
            <td key={i} className={`py-1.5 ${i ? "text-right" : ""}`}>
              {cell}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
)

// One series of weekly counts as columns. Hovering or focusing a column shows
// its week and value; the latest week and the highest are labeled.
function WeeklyColumns({ title, subtitle, weeks, values, unit }) {
  const [hover, setHover] = useState(null)
  const [asTable, setAsTable] = useState(false)
  // Headroom above the tallest column for its value label
  const top = niceTop(Math.max(0, ...values) * 1.15)
  const highest = values.indexOf(Math.max(...values))
  const last = values.length - 1

  return (
    <Card
      title={title}
      subtitle={subtitle}
      action={<TableToggle shown={asTable} onToggle={() => setAsTable((shown) => !shown)} />}
    >
      {asTable ? (
        <DataTable
          head={["Săptămâna din", unit]}
          rows={weeks.map((week, i) => [longDay(week), number.format(values[i])])}
        />
      ) : (
        <div className="flex gap-2">
          {/* Axis numbers */}
          <div className="relative h-40 w-6 flex-none text-right text-xs tabular-nums text-[hsl(var(--muted-foreground))]">
            {[top, top / 2, 0].map((tick, i) => (
              <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${(i / 2) * 100}%` }}>
                {number.format(tick)}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-40">
              {[0, 0.5, 1].map((share) => (
                <div
                  key={share}
                  className="absolute inset-x-0 h-px"
                  style={{ top: `${share * 100}%`, background: share === 1 ? "#c3c2b7" : GRID }}
                />
              ))}
              <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
                {values.map((value, i) => (
                  <button
                    key={weeks[i]}
                    type="button"
                    className="link-plain relative flex h-full items-end justify-center focus:outline-none"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    aria-label={`Săptămâna din ${longDay(weeks[i])}: ${number.format(value)} ${unit.toLowerCase()}`}
                  >
                    {value > 0 && (
                      <span
                        className="block max-w-6 rounded-t-[4px] transition-colors"
                        style={{
                          height: `${(value / top) * 100}%`,
                          background: hover === i ? BAR_HOVER : BAR,
                          width: "70%",
                        }}
                      />
                    )}
                    {(i === last || i === highest) && value > 0 && hover !== i && (
                      <span
                        className="absolute text-xs font-semibold tabular-nums text-[hsl(var(--foreground))]"
                        style={{ bottom: `calc(${(value / top) * 100}% + 4px)` }}
                      >
                        {number.format(value)}
                      </span>
                    )}
                    {hover === i && (
                      <span
                        className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border bg-white px-2 py-1 text-left shadow-md"
                        style={
                          // Above short columns; beside tall ones, so it stays inside the chart
                          value / top > 0.55
                            ? { top: 0, ...(i > values.length / 2 ? { right: "calc(50% + 16px)" } : { left: "calc(50% + 16px)" }) }
                            : { bottom: `calc(${(value / top) * 100}% + 6px)` }
                        }
                      >
                        <span className="block text-sm font-semibold tabular-nums">{number.format(value)}</span>
                        <span className="block text-xs text-[hsl(var(--muted-foreground))]">
                          din {longDay(weeks[i])}
                        </span>
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            {/* Week labels: every week on wide screens, every third on phones */}
            <div className="mt-1 grid text-[11px] text-[hsl(var(--muted-foreground))]" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
              {weeks.map((week, i) => (
                <span key={week} className={`relative h-4 ${(last - i) % 3 ? "invisible sm:visible" : ""}`}>
                  {/* Centered under its column, free to overhang the narrow slot */}
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{weekLabel(week)}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

// Rows of name · bar · figure, bars on one baseline
function RankedBars({ rows, total, emptyText }) {
  if (!rows.length) return <p className="text-sm text-[hsl(var(--muted-foreground))]">{emptyText}</p>
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
          <span className="truncate text-sm" title={row.label}>
            {row.label}
          </span>
          <span className="h-3">
            {row.count > 0 && (
              <span
                className="block h-full rounded-r-[4px]"
                style={{ width: `${(row.count / max) * 100}%`, background: BAR }}
              />
            )}
          </span>
          <span className="text-right text-sm tabular-nums">
            {number.format(row.count)}
            {total ? <span className="text-[hsl(var(--muted-foreground))]"> · {percent.format(row.count / total)}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  )
}

// ---------- Page ----------

const Stats = () => {
  usePageMeta({ title: "Cifrele SunăBine", noindex: true })
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${API_URL}/api/stats`, { withCredentials: true })
      setData(response.data)
      setError(null)
    } catch (err) {
      const status = err?.response?.status
      setError(status === 403 ? "forbidden" : status === 401 ? "login" : "failed")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (error === "forbidden" || error === "login") {
    return (
      <div className="page-container py-16 text-center">
        <h1 className="text-2xl font-semibold">Pagină privată</h1>
        <p className="mt-2 text-[hsl(var(--muted-foreground))]">
          {error === "login" ? "Intră în cont ca să continui." : "Pagina aceasta este doar pentru echipa SunăBine."}
        </p>
        <Link to={error === "login" ? "/login" : "/"} className="btn-primary link-plain mt-6 h-11">
          {error === "login" ? "Intră în cont" : "Înapoi la pagina principală"}
        </Link>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page-container py-16 text-center text-[hsl(var(--muted-foreground))]">
        {error ? "Nu am putut încărca cifrele. Încearcă din nou." : "Se încarcă…"}
      </div>
    )
  }

  const { totals, funnel, rates, perWeek, weeks, breakdowns } = data
  const thisWeek = (series) => series[series.length - 1]
  const updated = new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(data.generatedAt),
  )

  return (
    <div className={`page-container space-y-6 py-8 sm:py-12 ${loading ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cifrele SunăBine</h1>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            Numărate direct din baza de date, fără urmărirea vizitatorilor. Actualizat la {updated}.
          </p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="btn-outline h-10 px-4 text-sm">
          Reîmprospătează
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile
          label="Artiști"
          value={number.format(totals.performers)}
          change={thisWeek(perWeek.newPerformers)}
          note={`${number.format(totals.performersBookable)} pot fi rezervați acum · ${number.format(totals.performersWithPhoto)} cu poză`}
        />
        <StatTile label="Clienți" value={number.format(totals.clients)} change={thisWeek(perWeek.newClients)} />
        <StatTile
          label="Cereri de rezervare"
          value={number.format(totals.requests)}
          change={thisWeek(perWeek.requests)}
          note={`${countLabel(totals.upcomingConfirmed, "eveniment confirmat urmează", "evenimente confirmate urmează")}`}
        />
        <StatTile
          label="Rata de răspuns"
          value={rates.answerRate === null ? "—" : percent.format(rates.answerRate)}
          note="din cererile la care artiștii puteau răspunde"
        />
        <StatTile
          label="Rata de confirmare"
          value={rates.confirmationRate === null ? "—" : percent.format(rates.confirmationRate)}
          note="din cererile la care s-a răspuns"
        />
        <StatTile
          label="Timp median de răspuns"
          value={formatDuration(rates.medianAnswerHours)}
          note={
            rates.answerTimesMeasured
              ? `din ${countLabel(rates.answerTimesMeasured, "răspuns măsurat", "răspunsuri măsurate")} (din decembrie 2026)`
              : "se măsoară de la răspunsurile din decembrie 2026"
          }
        />
      </div>

      <WeeklyColumns
        title="Cereri de rezervare pe săptămână"
        subtitle="Ultimele 12 săptămâni, după data trimiterii"
        weeks={weeks}
        values={perWeek.requests}
        unit="Cereri"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <WeeklyColumns
          title="Artiști noi pe săptămână"
          subtitle="Conturi de artist create"
          weeks={weeks}
          values={perWeek.newPerformers}
          unit="Artiști"
        />
        <WeeklyColumns
          title="Clienți noi pe săptămână"
          subtitle="Conturi de client create"
          weeks={weeks}
          values={perWeek.newClients}
          unit="Clienți"
        />
      </div>

      <Card title="Ce se întâmplă cu cererile" subtitle="Toate cererile de până acum; procentele sunt din totalul lor">
        <RankedBars
          total={funnel.requests}
          emptyText="Încă nu există cereri de rezervare."
          rows={
            funnel.requests
              ? [
                  { label: "Trimise", count: funnel.requests },
                  { label: "Cu răspuns", count: funnel.answered },
                  { label: "Confirmate", count: funnel.confirmed },
                  { label: "Refuzate", count: funnel.rejected },
                  { label: "Încă în așteptare", count: funnel.pending },
                  { label: "Retrase de client", count: funnel.withdrawn },
                ]
              : []
          }
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Artiști pe oraș">
          <RankedBars rows={breakdowns.cities} emptyText="Încă nu sunt artiști." />
        </Card>
        <Card title="Genuri">
          <RankedBars
            rows={translated(breakdowns.genres, genreLabel)}
            emptyText="Încă nu sunt artiști."
          />
        </Card>
        <Card title="Evenimente cerute">
          <RankedBars
            rows={translated(breakdowns.eventTypes, eventTypeLabel)}
            emptyText="Încă nu există cereri."
          />
        </Card>
      </div>
    </div>
  )
}

export default Stats
