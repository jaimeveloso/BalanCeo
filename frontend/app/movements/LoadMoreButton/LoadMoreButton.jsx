import { useContext } from "react"
import { FinanceContext } from "@/context/FinanceContext"

function LoadMoreButton() {
  const { hasMoreMovements, loadMoreMovements, loading } = useContext(FinanceContext)

  if (!hasMoreMovements) return null

  return (
    <button
      type="button"
      onClick={loadMoreMovements}
      disabled={loading}
      className="self-center text-sm font-semibold text-blue-700 hover:text-blue-900 hover:cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-wait dark:text-blue-300 dark:hover:text-blue-200"
    >
      Ver más
    </button>
  )
}
export default LoadMoreButton
