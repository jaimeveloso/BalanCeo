const Budget = require("../models/Budget")
const Movement = require("../models/Movement")
const asyncHandler = require("../utils/asyncHandler")

const getAll = asyncHandler(async (req, res) => {
  const { id: userId } = req.user
  const userBudgets = await Budget.find({ userId: userId })
  res.status(200).json(userBudgets)
})

const getById = asyncHandler(async (req, res) => {
  const { id: budgetId } = req.params
  const { id: userId } = req.user
  const budget = await Budget.findOne({ _id: budgetId, userId: userId })
  if (!budget) {
    return res.status(404).json({ error: "Budget does not exist" })
  }
  return res.status(200).json(budget)
})

const create = asyncHandler(async (req, res) => {
  const { type, limitCents, category, name } = req.body
  const { id: userId } = req.user
  const data = { userId, type, limitCents }
  if (type === "monthly") {
    data.category = category
  }
  if (type === "general") {
    data.name = name
  }
  const budget = await Budget.create(data)
  return res.status(201).json(budget)
})

const update = asyncHandler(async (req, res) => {
  const { id: budgetId } = req.params
  const { id: userId } = req.user
  const { limitCents, category, name } = req.body
  const budget = await Budget.findOne({ _id: budgetId, userId: userId })
  if (!budget) {
    return res.status(404).json({ error: "Budget does not exist" })
  }
  budget.limitCents = limitCents
  if (budget.type === "monthly") {
    budget.category = category
  }
  if (budget.type === "general") {
    budget.name = name
  }
  await budget.save()
  return res.status(200).json(budget)
})

const remove = asyncHandler(async (req, res) => {
  const { id: budgetId } = req.params
  const { id: userId } = req.user
  const budget = await Budget.findOneAndDelete({ _id: budgetId, userId: userId })
  if (!budget) {
    return res.status(404).json({ error: "Budget does not exist" })
  }
  await Movement.updateMany({ userId, budgetId }, { $unset: { budgetId: 1 } })
  return res.status(204).send()
})

module.exports = { getAll, getById, create, update, remove }
