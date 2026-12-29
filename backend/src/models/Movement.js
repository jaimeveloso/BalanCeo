const mongoose = require("mongoose")
const categories = require("../config/categories")

const movementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      enum: Object.values(categories).flat(),
      required: true,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },
    amountCents: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: function (value) {
          return Number.isInteger(value)
        },
        message: (quantity) =>
          `${quantity.value} must be in cents and be a whole number without decimals`,
      },
    },
    date: {
      type: Date,
      required: true,
    },
    budgetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Budget",
    },
  },
  {
    timestamps: true,
  },
)

movementSchema.index({ userId: 1, date: -1 })

module.exports = mongoose.model("Movement", movementSchema)
