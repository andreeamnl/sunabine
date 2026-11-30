// The centered card used by the password pages: a title, a short line under
// it, and the form or message inside a card
const AuthCard = ({ title, subtitle, children }) => (
  <div className="page-container flex min-h-[70vh] flex-col justify-center py-12">
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-center text-3xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-center text-[hsl(var(--muted-foreground))]">{subtitle}</p>}
      <div className="card mt-8 p-6 shadow-lg sm:p-8">{children}</div>
    </div>
  </div>
)

export default AuthCard
