const asyncHandler = require("../utils/asyncHandler")
const { getSummary } = require("../db/summary")

const summary = asyncHandler(async (req, res) => {
  const result = await getSummary(req.user.id)
  return res.status(200).json(result)
})

module.exports = { summary }
