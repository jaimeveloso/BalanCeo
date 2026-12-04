"use client"
import { useCallback, useContext, useEffect, useState } from "react"
import { FinanceContext } from "./FinanceContext"
import { AuthContext } from "./AuthContext"
import { SCREENS } from "@/app/config/screens"
import { BANNER_VISIBLE_TIME } from "@/app/config/callTimes"
import { apiRequest } from "@/app/utils/apiClient"

const CENTS_PER_EURO = 100

function showBanner(setBanner) {
  setBanner(true)
  setTimeout(() => setBanner(false), BANNER_VISIBLE_TIME)
}

function fromApi(movement) {
  const euros = movement.amountCents / CENTS_PER_EURO
  return {
    id: movement._id,
    title: movement.title,
    category: movement.category,
    money: movement.type === "expense" ? -euros : euros,
    date: movement.date,
    description: movement.description,
  }
}

function toApi(movement) {
  return {
    title: movement.title,
    category: movement.category,
    amountCents: Math.round(Math.abs(movement.money) * CENTS_PER_EURO),
    date: movement.date,
    description: movement.description,
  }
}

function FinanceProvider({ children }) {
  const { user } = useContext(AuthContext)
  const [formData, setFormData] = useState([])
  const [detailMovement, setDetailMovement] = useState(null)
  const [selectedPage, setSelectedPage] = useState(SCREENS.LIST)
  const [loading, setLoading] = useState(false)
  const [addedMovementBanner, setAddedMovementBanner] = useState(false)
  const [deletedMovementBanner, setDeletedMovementBanner] = useState(false)
  const [errorBanner, setErrorBanner] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [openCreate, setOpenCreate] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [budgets, setBudgets] = useState({})
  const [openBudget, setOpenBudget] = useState(false)

  const setBudget = (category, amount) => {
    setBudgets((prev) => ({ ...prev, [category]: amount }))
  }
  const removeBudget = (category) => {
    setBudgets((prev) => {
      const { [category]: _removed, ...rest } = prev
      return rest
    })
  }

  const showError = useCallback((message) => {
    setErrorMessage(message)
    showBanner(setErrorBanner)
  }, [])

  useEffect(() => {
    if (!user) {
      setFormData([])
      setDetailMovement(null)
      return
    }
    let cancelled = false
    async function loadMovements() {
      setLoading(true)
      try {
        const movements = await apiRequest("/movements")
        if (!cancelled) setFormData(movements.map(fromApi))
      } catch {
        if (!cancelled) showError("No se pudieron cargar los movimientos")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadMovements()
    return () => {
      cancelled = true
    }
  }, [user, showError])

  async function addMovement(movement) {
    setLoading(true)
    try {
      const created = await apiRequest("/movements", {
        method: "POST",
        body: toApi(movement),
      })
      setFormData((prev) => [...prev, fromApi(created)])
      showBanner(setAddedMovementBanner)
    } catch {
      showError("No se pudo guardar el movimiento")
    } finally {
      setLoading(false)
    }
  }
  function selectDetailMovement(data) {
    setDetailMovement(data)
  }
  function changeScreenAtMovement(page) {
    setSelectedPage(page)
  }
  async function deleteMovement(id) {
    setLoading(true)
    try {
      await apiRequest(`/movements/${id}`, { method: "DELETE" })
      setFormData((prev) => prev.filter((movement) => movement.id !== id))
      setDetailMovement((prev) => (prev?.id === id ? null : prev))
      showBanner(setDeletedMovementBanner)
    } catch {
      showError("No se pudo eliminar el movimiento")
    } finally {
      setLoading(false)
    }
  }
  const isDetailSelected = (id) => {
    return detailMovement?.id === id
  }
  function handleDetailSelection(data) {
    if (isDetailSelected(data.id)) {
      setDetailMovement(null)
    } else {
      setDetailMovement(data)
    }
  }

  return (
    <FinanceContext.Provider
      value={{
        addMovement,
        deleteMovement,
        formData,
        detailMovement,
        setDetailMovement,
        selectDetailMovement,
        changeScreenAtMovement,
        selectedPage,
        setSelectedPage,
        loading,
        addedMovementBanner,
        deletedMovementBanner,
        errorBanner,
        errorMessage,
        isDetailSelected,
        handleDetailSelection,
        openCreate,
        setOpenCreate,
        isDark,
        setIsDark,
        budgets,
        setBudget,
        removeBudget,
        openBudget,
        setOpenBudget,
      }}
    >
      {children}
    </FinanceContext.Provider>
  )
}
export default FinanceProvider
