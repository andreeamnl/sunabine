import { createPortal } from "react-dom"

// Renders full-screen layers (dialogs, sheets, the story viewer) directly
// under <body>. Inside the page they'd be trapped by any parent with a CSS
// transform or animation, which makes "fixed" mean "inside that parent".
const Overlay = ({ children }) => createPortal(children, document.body)

export default Overlay
