const mongoose = require("mongoose")
const categories = require("../config/categories")

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["monthly", "general"],
      required: true,
    },
    limitCents: {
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
    category: {
      type: String,
      enum: categories.expense,
      required: function () {
        return this.type === "monthly"
      },
    },
    name: {
      type: String,
      trim: true,
      required: function () {
        return this.type === "general"
      },
    },
  },
  {
    timestamps: true,
  },
)

budgetSchema.index(
  { userId: 1, category: 1 },
  { unique: true, partialFilterExpression: { type: "monthly" } },
)

module.exports = mongoose.model("Budget", budgetSchema)
