import { useTranslation } from "react-i18next"
// Messages after saving: a green one that fades away by itself, and a red
// one (e.g. an invalid link) that stays until closed
const DashboardMessages = ({ success, successVisible, error, onCloseError }) => {
  const { t } = useTranslation()
  return (
  <>
    {success && (
      <div
        className={`fixed top-6 right-6 z-50 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center shadow-lg transition-all duration-300 ${
          successVisible ? "opacity-100 transform translate-y-0" : "opacity-0 transform -translate-y-4"
        }`}
      >
        <svg className="h-5 w-5 mr-2 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span className="font-medium">{success}</span>
      </div>
    )}

    {error && (
      <div
        role="alert"
        className="fixed top-6 right-6 z-50 max-w-sm p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-3 shadow-lg"
      >
        <span className="font-medium">{error}</span>
        <button type="button" onClick={onCloseError} className="ml-auto text-red-500 hover:text-red-700" aria-label={t("Închide")}>
          ✕
        </button>
      </div>
    )}
  </>
  )
}

export default DashboardMessages
