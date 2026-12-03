const express = require("express")
const router = express.Router()
const { getAll, getById, create, update, remove } = require("../controllers/movements")
const { requireAuth } = require("../middlewares/auth")

router.get("/", requireAuth, getAll)
router.post("/", requireAuth, create)
router.get("/:id", requireAuth, getById)
router.patch("/:id", requireAuth, update)
router.delete("/:id", requireAuth, remove)

module.exports = router
