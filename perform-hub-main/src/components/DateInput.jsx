import { useTranslation } from "react-i18next"
// A date field that behaves the same on every phone and computer. An empty
// date field on an iPhone is a blank box (Safari shows no "zz.ll.aaaa" hint),
// so while no date is picked this shows a hint instead, like the other
// fields' "Orice gen" / "Orice oraș". The native date picker still opens on tap.
const DateInput = ({ value, placeholder, className = "", ...props }) => {
  const { t } = useTranslation()
  return (
  <div className="relative">
    <input
      type="date"
      value={value}
      // block, not the fields' usual flex: Chrome puts the calendar icon in the middle otherwise
      className={`input peer block ${value ? "" : "text-transparent focus:text-[hsl(var(--foreground))]"} ${className}`}
      {...props}
    />
    {!value && (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-[hsl(var(--muted-foreground))] peer-focus:hidden sm:text-sm"
      >
        {placeholder ?? t("Oricând")}
      </span>
    )}
  </div>
  )
}

export default DateInput
