import { useEffect } from "react"
import { createPortal } from "react-dom"

// Renders full-screen layers (dialogs, sheets, the story viewer) directly
// under <body>. Inside the page they'd be trapped by any parent with a CSS
// transform or animation, which makes "fixed" mean "inside that parent".
//
// cover: the layer's background color, for layers that fill a phone screen.
// iPhone Safari draws its address bar and toolbar over the page, and around a
// full-screen layer the page itself stayed visible under them. While such a
// layer is open on a phone, the page is hidden and its background (and the
// browser's toolbar tint) takes the layer's color, so the layer looks like it
// fills the whole screen. The page behind also stops scrolling.
const PHONE = "(max-width: 639px)"

const Overlay = ({ children, cover = null }) => {
  useEffect(() => {
    if (!cover) return undefined
    const html = document.documentElement
    const { body } = document
    const root = document.getElementById("root")
    let themeColor = document.querySelector('meta[name="theme-color"]')
    const addedThemeColor = !themeColor
    const before = {
      overflow: body.style.overflow,
      htmlBackground: html.style.backgroundColor,
      bodyBackground: body.style.backgroundColor,
      rootVisibility: root?.style.visibility ?? "",
      themeColor: themeColor?.getAttribute("content"),
    }

    body.style.overflow = "hidden"
    if (window.matchMedia(PHONE).matches) {
      html.style.backgroundColor = cover
      body.style.backgroundColor = cover
      if (root) root.style.visibility = "hidden"
      if (addedThemeColor) {
        themeColor = document.createElement("meta")
        themeColor.name = "theme-color"
        document.head.appendChild(themeColor)
      }
      themeColor.setAttribute("content", cover)
    }

    return () => {
      body.style.overflow = before.overflow
      html.style.backgroundColor = before.htmlBackground
      body.style.backgroundColor = before.bodyBackground
      if (root) root.style.visibility = before.rootVisibility
      if (addedThemeColor) themeColor?.remove()
      else if (themeColor && before.themeColor != null) themeColor.setAttribute("content", before.themeColor)
    }
  }, [cover])

  return createPortal(children, document.body)
}

export default Overlay
