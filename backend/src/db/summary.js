const Movement = require("../models/Movement")
const mongoose = require("mongoose")

async function getTotals(userId) {
  const result = await Movement.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
      },
    },
    {
      $group: {
        _id: {
          type: "$type",
          category: "$category",
        },
        total: {
          $sum: "$amountCents",
        },
      },
    },
    {
      $project: {
        type: "$_id.type",
        category: "$_id.category",
        total: 1,
        _id: 0,
      },
    },
  ])
  return result
}

async function getSummary(userId) {
  const result = await getTotals(userId)
  const balance = result.reduce(
    (acc, current) => {
      if (current.type === "income") {
        acc.incomeCents += current.total
      } else if (current.type === "expense") {
        acc.expenseCents += current.total
        if (acc.expenseByCategory[current.category]) {
          acc.expenseByCategory[current.category] += current.total
        } else {
          acc.expenseByCategory[current.category] = current.total
        }
      }
      return acc
    },
    { incomeCents: 0, expenseCents: 0, balanceCents: 0, expenseByCategory: {} },
  )
  balance.balanceCents = balance.incomeCents - balance.expenseCents
  return balance
}

module.exports = { getTotals, getSummary }
