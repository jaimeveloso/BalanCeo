import Image from "next/image"
import Link from "next/link"

const TABS = [
  { href: "/login", label: "Entrar" },
  { href: "/register", label: "Crear cuenta" },
]

function AuthLayout({ activeHref, title, subtitle, children }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-slate-100 sm:px-4 sm:py-16 dark:bg-slate-900">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-80 sm:h-96 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950"
      />
      <div className="relative flex w-full max-w-md flex-col sm:gap-6 max-sm:flex-1">
        <div className="flex flex-col items-center px-4 py-7 text-white sm:py-0">
          <Image
            src="/rounded-balanceo.png"
            alt=""
            width={72}
            height={72}
            loading="eager"
            className="size-16 sm:size-18 rounded-full ring-2 ring-white/25 shadow-lg shadow-black/30"
          />
          <p className="mt-3 font-brand text-3xl font-bold tracking-tight">
            Balan<span className="text-sky-300">Ceo</span>
          </p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.2em] text-blue-200/80 dark:text-slate-400">
            El CEO de tu economía
          </p>
        </div>
        <main className="flex flex-col gap-6 bg-white px-6 pt-6 pb-8 shadow-xl max-sm:flex-1 max-sm:rounded-t-[2rem] sm:rounded-3xl sm:border sm:border-slate-200 sm:p-8 dark:bg-slate-800 dark:sm:border-slate-700">
          <nav className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 text-center text-sm font-semibold dark:bg-slate-900/60">
            {TABS.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={tab.href === activeHref ? "page" : undefined}
                className={`rounded-xl py-2.5 transition-colors ${
                  tab.href === activeHref
                    ? "bg-white text-blue-800 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-blue-800 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}
export default AuthLayout
