import { useEffect } from "react"
import { useNotificationStore } from "../store/notificationStore"

const EVERY_MS = 60_000

// Keeps the bell's badge current while someone is logged in: checks right
// away, then every minute and whenever they come back to the tab.
export function useNotificationPolling(isAuthenticated) {
  const { fetchCount, reset } = useNotificationStore()

  useEffect(() => {
    if (!isAuthenticated) {
      reset()
      return undefined
    }
    fetchCount()
    const timer = setInterval(fetchCount, EVERY_MS)
    const onVisible = () => document.visibilityState === "visible" && fetchCount()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [isAuthenticated, fetchCount, reset])
}
