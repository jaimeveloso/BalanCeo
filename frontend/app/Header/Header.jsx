import Link from "next/link"
import Button from "../../components/ui/Button/Button"
import Image from "next/image"
import { useContext, useState } from "react"
import { FinanceContext } from "@/context/FinanceContext"
import { AuthContext } from "@/context/AuthContext"
import Switch from "@/components/ui/Switch/Switch"
import PlusIcon from "@/components/ui/icons/PlusIcon"
import LogoutIcon from "@/components/ui/icons/LogoutIcon"

function Header() {
  const { setOpenCreate } = useContext(FinanceContext)
  const { user, logout } = useContext(AuthContext)

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 shadow-lg shadow-blue-950/20 dark:from-slate-800 dark:via-slate-800 dark:to-slate-800 dark:border-b dark:border-slate-700 dark:shadow-black/30">
      <div className="max-w-6xl mx-auto grid grid-cols-[1fr_auto_1fr] gap-2 md:gap-4 px-4 md:px-6 py-3 sm:py-4 items-center text-white">
        <div className="flex items-center shrink-0">
          <Link href="/" className="group flex items-center gap-3">
            <Image
              src="/rounded-balanceo.png"
              alt="mini-logo"
              width={50}
              height={50}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full ring-2 ring-white/25 shadow-lg shadow-black/30 transition-transform duration-200 group-hover:scale-105 hover:cursor-pointer"
            />

            <div className="flex flex-col leading-none">
              <span className="font-brand text-xl sm:text-2xl font-bold tracking-tight hover:cursor-pointer">
                Balan<span className="text-sky-300">Ceo</span>
              </span>
              <span className="hidden sm:block mt-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-blue-200/70 dark:text-slate-400">
                El CEO de tu economía
              </span>
            </div>
          </Link>
        </div>
        <Button
          onClick={() => setOpenCreate(true)}
          className="hover:cursor-pointer rounded-lg py-2 px-3 md:px-4 text-sm font-semibold bg-white text-blue-900 shadow-sm hover:bg-blue-50 active:scale-95 transition dark:bg-blue-800 dark:text-slate-100 dark:hover:bg-blue-700 max-sm:fixed max-sm:inset-x-0 max-sm:mx-auto max-sm:bottom-0 max-sm:flex max-sm:h-14 max-sm:w-16 max-sm:items-center max-sm:justify-center max-sm:p-0 max-sm:origin-bottom max-sm:rounded-t-[1.375rem] max-sm:rounded-b-none max-sm:shadow-none max-sm:bg-[#4d6dff] max-sm:text-white max-sm:hover:bg-[#4d6dff] max-sm:dark:bg-[#4d6dff] max-sm:dark:hover:bg-[#4d6dff] max-sm:before:absolute max-sm:before:bottom-0 max-sm:before:-left-4 max-sm:before:size-4 max-sm:before:bg-[radial-gradient(circle_at_top_left,transparent_1rem,#4d6dff_1rem)] max-sm:after:absolute max-sm:after:bottom-0 max-sm:after:-right-4 max-sm:after:size-4 max-sm:after:bg-[radial-gradient(circle_at_top_right,transparent_1rem,#4d6dff_1rem)]"
        >
          <PlusIcon className="h-7 w-7 sm:hidden" />
          <span className="max-sm:sr-only">Crear Movimiento</span>
        </Button>
        <div className="flex items-center col-start-3 gap-4 md:gap-6 justify-self-end">
          <Switch />
          <span className="hidden md:block text-sm font-medium text-blue-100">
            Hola {user?.name}
          </span>
          <Button
            onClick={logout}
            className="hover:cursor-pointer whitespace-nowrap rounded-lg p-2 sm:px-3 md:px-4 text-sm font-semibold border border-white/30 text-white hover:bg-white/10 active:scale-95 transition"
          >
            <LogoutIcon className="h-5 w-5 sm:hidden" />
            <span className="max-sm:sr-only">Cerrar sesión</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
export default Header
