"use client"
import { useContext, useEffect } from "react"
import Card from "./Card/Card"
import List from "./List/List"
import { SCREENS } from "../config/screens"
import Header from "../Header/Header"
import { FinanceContext } from "@/context/FinanceContext"

const INITIAL_COUNT = 10

function Movements() {
  const { selectedPage, setFormData, setDetailMovement } = useContext(FinanceContext)

  useEffect(() => {
    return () => {
      setFormData((prev) => prev.slice(0, INITIAL_COUNT))
      setDetailMovement(null)
    }
  }, [setFormData, setDetailMovement])

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900">
      {selectedPage === SCREENS.LIST && (
        <div className="min-h-screen max-sm:pb-20">
          <Header />
          <List />
        </div>
      )}
      {selectedPage === SCREENS.CARD && (
        <div className="min-h-screen max-sm:pb-20">
          <Header />
          <Card />
        </div>
      )}
    </div>
  )
}
export default Movements
