const express = require("express")
const app = express()
const { errorHandler } = require("./middlewares/errorHandler")
const authRouter = require("./routes/auth")
const movementRouter = require("./routes/movements")
const summaryRouter = require("./routes/summary")
const budgetRouter = require("./routes/budgets")
const cors = require("cors")
app.use(express.json())

app.use(cors({ origin: ["http://localhost:3000", "https://balanceo-delta.vercel.app"] }))
app.use("/auth", authRouter)
app.use("/movements", movementRouter)
app.use("/summary", summaryRouter)
app.use("/budgets", budgetRouter)

app.use(errorHandler)

module.exports = app
