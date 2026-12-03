const express = require("express")
const router = express.Router()
const { getAll, getById, create, update, remove } = require("../controllers/movements")
const { requireAuth } = require("../middlewares/auth")
const { validateBody, movementSchema } = require("../middlewares/validate")

router.get("/", requireAuth, getAll)
router.post("/", requireAuth, validateBody(movementSchema), create)
router.get("/:id", requireAuth, getById)
router.put("/:id", requireAuth, validateBody(movementSchema), update)
router.delete("/:id", requireAuth, remove)

module.exports = router
