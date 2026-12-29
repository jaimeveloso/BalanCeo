const express = require("express")
const router = express.Router()
const { getAll, getById, create, update, remove } = require("../controllers/budgets")
const { requireAuth } = require("../middlewares/auth")
const { budgetSchema, budgetUpdateSchema, validateBody } = require("../middlewares/validate")

router.get("/", requireAuth, getAll)
router.get("/:id", requireAuth, getById)
router.post("/", requireAuth, validateBody(budgetSchema), create)
router.put("/:id", requireAuth, validateBody(budgetUpdateSchema), update)
router.delete("/:id", requireAuth, remove)

module.exports = router
