import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import { lazy, Suspense, useEffect } from "react"
import { useTranslation } from "react-i18next"
import Navbar from "./components/Navbar"
import Footer from "./components/Footer"
import ScrollToTop from "./components/ScrollToTop"
import HomePage from "./pages/HomePage"
import BrowsePerformers from "./pages/BrowsePerformers"
import PerformerProfile from "./pages/PerformerProfile"
import Login from "./pages/Login"
import Register from "./pages/Register"
import ForgotPassword from "./pages/ForgotPassword"
import ResetPassword from "./pages/ResetPassword"
import PrivacyPolicy from "./pages/PrivacyPolicy"
import Terms from "./pages/Terms"
import AccountDeleted from "./pages/AccountDeleted"
import NotFound from "./pages/NotFound"
import { useAuthStore } from "./store/authStore"
import axios from "axios"

// Only signed-in users open the dashboard, and it carries the photo editor,
// so it's downloaded when first needed instead of with every page
const Dashboard = lazy(() => import("./pages/Dashboard"))
// The private stats page, for SunăBine's team only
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
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/account-deleted" element={<AccountDeleted />} />
            <Route
              path="/stats"
              element={
                <Suspense fallback={<div className="page-container py-16 text-center text-[hsl(var(--muted-foreground))]">{t("Se încarcă…")}</div>}>
                  <Stats />
                </Suspense>
              }
            />
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<div className="page-container py-16 text-center text-[hsl(var(--muted-foreground))]">{t("Se încarcă…")}</div>}>
                  <Dashboard />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  )
}

export default App
