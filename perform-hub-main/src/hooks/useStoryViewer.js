import { useCallback, useEffect, useState } from "react"

// Opens the full-screen story viewer as its own step in the browser history,
// so the phone's back gesture (or the back button) closes the viewer instead
// of leaving the page. index is the item shown first, or null when closed.
export function useStoryViewer() {
  const [index, setIndex] = useState(null)

  useEffect(() => {
    const onPop = () => setIndex(null)
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  const open = useCallback((startIndex = 0) => {
    window.history.pushState({ ...window.history.state, storyViewer: true }, "")
    setIndex(startIndex)
  }, [])

  const close = useCallback(() => {
    // Going back removes the step added by open(); popstate then closes it
    if (window.history.state?.storyViewer) window.history.back()
    else setIndex(null)
  }, [])

  return { index, open, close }
}
