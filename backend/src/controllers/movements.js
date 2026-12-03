const asyncHandler = require("../utils/asyncHandler")
const Movement = require("../models/Movement")
const categories = require("../config/categories")

function getType(category) {
  return Object.keys(categories).find((type) => categories[type].includes(category))
}

const getAll = asyncHandler(async (req, res) => {
  const movements = await Movement.find({ userId: req.user.id })
  return res.status(200).json(movements)
})

const getById = asyncHandler(async (req, res) => {
  const movementId = req.params.id
  const userId = req.user.id
  const movement = await Movement.findOne({ _id: movementId, userId: userId })
  if (!movement) {
    return res.status(404).json({ error: "Movement does not exist" })
  }
  return res.status(200).json(movement)
})

const create = asyncHandler(async (req, res) => {
  const { title, description, category, amountCents, date } = req.body
  const movement = await Movement.create({
    userId: req.user.id,
    title,
    description,
    category,
    type: getType(category),
    amountCents,
    date,
  })
  return res.status(201).json(movement)
})

const update = asyncHandler(async (req, res) => {
  const movementId = req.params.id
  const userId = req.user.id
  const movement = await Movement.findOne({ _id: movementId, userId: userId })
  if (!movement) {
    return res.status(404).json({ error: "Movement does not exist" })
  }
  const { title, description, category, amountCents, date } = req.body
  if (title !== undefined) movement.title = title
  if (description !== undefined) movement.description = description
  if (category !== undefined) {
    movement.category = category
    movement.type = getType(category)
  }
  if (amountCents !== undefined) movement.amountCents = amountCents
  if (date !== undefined) movement.date = date
  await movement.save()
  return res.status(200).json(movement)
})

const remove = asyncHandler(async (req, res) => {
  const movementId = req.params.id
  const userId = req.user.id
  const movement = await Movement.findOneAndDelete({ _id: movementId, userId: userId })
  if (!movement) {
    return res.status(404).json({ error: "Movement does not exist" })
  }
  return res.status(204).send()
})

module.exports = { getAll, getById, create, update, remove }
