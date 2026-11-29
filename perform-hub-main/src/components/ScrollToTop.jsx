import { useEffect } from "react"
import { useLocation, useNavigationType } from "react-router-dom"

// Opens every new page at the top. Without it a page kept the previous page's
// scroll position: on a phone, "Caută" opened the results already scrolled
// past the filters. Back/forward is left alone so the browser can return the
// visitor to where they were, and filter changes (same page) don't jump.
const ScrollToTop = () => {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0)
  }, [pathname, navigationType])

  return null
}

export default ScrollToTop
