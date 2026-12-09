import React from "react"
// Languages first, so every page renders in the right one from the start
import "./i18n"
import ReactDOM from "react-dom/client"
import App from "./App.jsx"
// Brand font, bundled with the site (no request to Google Fonts)
import "@fontsource-variable/plus-jakarta-sans"
import "./index.css"
import axios from "axios"

// Set default base URL for axios
axios.defaults.baseURL = import.meta.env.VITE_API_URL;

// Add a request interceptor to include the token in every request
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token")
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
