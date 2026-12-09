import { useTranslation } from "react-i18next"
// The "Salvează" button of the dashboard's availability and profile tabs,
// with a spinner while saving
const SaveButton = ({ onClick, saving }) => {
  const { t } = useTranslation()
  return (
  <button onClick={onClick} disabled={saving} className="btn-primary hover-glow">
    {saving ? (
      <div className="flex items-center">
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
        {t("Se salvează…")}
      </div>
    ) : (
      <div className="flex items-center">
        <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
          />
        </svg>
        {t("Salvează")}
      </div>
    )}
  </button>
  )
}

export default SaveButton
