import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import { lazy, Suspense, useEffect } from "react"
import { useTranslation } from "react-i18next"
import Navbar from "./components/Navbar"
import Footer from "./components/Footer"
import ScrollToTop from "./components/ScrollToTop"
import HomePage from "./pages/HomePage"
import BrowsePerformers from "./pages/BrowsePerformers"
import PerformerProfile from "./pages/PerformerProfile"
import NotFound from "./pages/NotFound"
import { useAuthStore } from "./store/authStore"
import axios from "axios"

// The pages people arrive on (home, artists, a shared profile) come with the
// site; the rest are downloaded when first opened, so the first visit loads
// less. The dashboard also carries the photo editor; the stats page is for
// SunăBine's team only.
const Login = lazy(() => import("./pages/Login"))
const Register = lazy(() => import("./pages/Register"))
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"))
const ResetPassword = lazy(() => import("./pages/ResetPassword"))
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"))
const Terms = lazy(() => import("./pages/Terms"))
const AccountDeleted = lazy(() => import("./pages/AccountDeleted"))
const Dashboard = lazy(() => import("./pages/Dashboard"))
const Stats = lazy(() => import("./pages/Stats"))

function App() {
  const { checkAuth } = useAuthStore()
  // Re-renders the whole site when the language changes
  const { t } = useTranslation()

  useEffect(() => {
    // A refused login token (expired, or the password changed) re-checks the
    // session, which logs the person out
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
          if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
            checkAuth()
          }
        }
        return Promise.reject(error)
      },
    )

    checkAuth()

    return () => {
      // Remove the interceptor when the component unmounts
      axios.interceptors.response.eject(interceptor)
    }
  }, [checkAuth])

  // A page that's downloaded when first opened. The placeholder is a screen
  // tall, so the footer doesn't jump when the page appears.
  const later = (page) => (
    <Suspense fallback={<div className="page-container min-h-screen py-16 text-center text-[hsl(var(--muted-foreground))]">{t("Se încarcă…")}</div>}>
      {page}
    </Suspense>
  )

  return (
    <Router>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen">
        <Navbar />
        {/* Room for the navbar, which is pinned from tablet width up */}
        <main className="flex-grow md:pt-20">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/browse" element={<BrowsePerformers />} />
            <Route path="/performer/:id" element={<PerformerProfile />} />
            <Route path="/login" element={later(<Login />)} />
            <Route path="/register" element={later(<Register />)} />
            <Route path="/forgot-password" element={later(<ForgotPassword />)} />
            <Route path="/reset-password" element={later(<ResetPassword />)} />
            <Route path="/privacy" element={later(<PrivacyPolicy />)} />
            <Route path="/terms" element={later(<Terms />)} />
            <Route path="/account-deleted" element={later(<AccountDeleted />)} />
            <Route path="/stats" element={later(<Stats />)} />
            <Route path="/dashboard" element={later(<Dashboard />)} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  )
}

export default App
