const asyncHandler = require("../utils/asyncHandler")
const Movement = require("../models/Movement")
const Budget = require("../models/Budget")
const categories = require("../config/categories")
const MAX_LIMIT = 50
const DEFAULT_LIMIT = 10
const DEFAULT_PAGE = 1
const SORT_ORDER = { asc: 1, desc: -1 }

function getType(category) {
  return Object.keys(categories).find((type) => categories[type].includes(category))
}

function buildFilter(userId, query) {
  const { category, minAmount, maxAmount, from, to } = query
  const filter = { userId }
  if (category) {
    filter.category = category
  }

  if (minAmount || maxAmount) {
    filter.amountCents = {}
    if (minAmount) {
      filter.amountCents.$gte = Number(minAmount)
    }
    if (maxAmount) {
      filter.amountCents.$lte = Number(maxAmount)
    }
  }

  if (from || to) {
    filter.date = {}
    if (from) {
      filter.date.$gte = new Date(from)
    }
    if (to) {
      filter.date.$lte = new Date(to)
    }
  }
  return filter
}

async function checkBudget(budgetId, category, userId) {
  if (getType(category) !== "expense") {
    return { status: 400, message: "Category must be expense" }
  }
  const budget = await Budget.findOne({ _id: budgetId, userId: userId })
  if (!budget) {
    return { status: 404, message: "Budget does not exist" }
  }
  if (budget.type !== "general") {
    return { status: 400, message: "Budget must be general" }
  }
  return null
}

const getAll = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.user.id, req.query)
  const { sort, page, limit } = req.query
  const pageNumber = Number(page) || DEFAULT_PAGE
  const limitNumber = Math.min(Number(limit) || DEFAULT_LIMIT, MAX_LIMIT)
  const order = sort === "asc" ? SORT_ORDER.asc : SORT_ORDER.desc
  const movements = await Movement.find(filter)
    .sort({ date: order, _id: order })
    .skip((pageNumber - 1) * limitNumber)
    .limit(limitNumber)
  const total = await Movement.countDocuments(filter)
  const totalPages = Math.ceil(total / limitNumber)
  return res.status(200).json({
    data: movements,
    total,
    page: pageNumber,
    limit: limitNumber,
    totalPages,
  })
})

const getById = asyncHandler(async (req, res) => {
  const { id: movementId } = req.params
  const { id: userId } = req.user
  const movement = await Movement.findOne({ _id: movementId, userId: userId })
  if (!movement) {
    return res.status(404).json({ error: "Movement does not exist" })
  }
  return res.status(200).json(movement)
})

const create = asyncHandler(async (req, res) => {
  const { title, description, category, amountCents, date, budgetId } = req.body
  const { id: userId } = req.user
  if (budgetId) {
    const error = await checkBudget(budgetId, category, userId)
    if (error) {
      return res.status(error.status).json({ error: error.message })
    }
  }
  const movement = await Movement.create({
    userId,
    title,
    description,
    category,
    type: getType(category),
    amountCents,
    date,
    budgetId,
  })
  return res.status(201).json(movement)
})

const update = asyncHandler(async (req, res) => {
  const { id: movementId } = req.params
  const { id: userId } = req.user
  const movement = await Movement.findOne({ _id: movementId, userId: userId })
  if (!movement) {
    return res.status(404).json({ error: "Movement does not exist" })
  }
  const { title, description, category, amountCents, date, budgetId } = req.body
  if (budgetId) {
    const error = await checkBudget(budgetId, category, userId)
    if (error) {
      return res.status(error.status).json({ error: error.message })
    }
  }
  movement.title = title
  movement.description = description
  movement.category = category
  movement.type = getType(category)
  movement.amountCents = amountCents
  movement.date = date
  movement.budgetId = budgetId
  await movement.save()
  return res.status(200).json(movement)
})

const remove = asyncHandler(async (req, res) => {
  const { id: movementId } = req.params
  const { id: userId } = req.user
  const movement = await Movement.findOneAndDelete({ _id: movementId, userId: userId })
  if (!movement) {
    return res.status(404).json({ error: "Movement does not exist" })
  }
  return res.status(204).send()
})

module.exports = { getAll, getById, create, update, remove }
