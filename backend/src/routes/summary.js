const express = require("express")
const router = express.Router()
const { summary } = require("../controllers/summary")
const { requireAuth } = require("../middlewares/auth")

router.get("/", requireAuth, summary)

module.exports = router
