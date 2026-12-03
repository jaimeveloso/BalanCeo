const categories = require("../config/categories")

const required = () => (value) => {
  if (value === null || value === undefined || value === "") {
    return "Requirement error"
  }
  return null
}

const minLength = (min) => (value) => {
  if (value.length < min) {
    return `Minimum length is ${min}`
  }
  return null
}

const maxLength = (max) => (value) => {
  if (value === null || value === undefined) {
    return null
  }
  if (value.length > max) {
    return `Maximum length is ${max}`
  }
  return null
}

const isEmail = () => (value) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!regex.test(value)) {
    return "Invalid email"
  }
  return null
}

const isPositiveNumber = () => (value) => {
  if (!Number.isInteger(value) || value <= 0) {
    return `${value} must not have decimals and must be a positive number`
  }
  return null
}

const isCategory = () => (value) => {
  if (!Object.values(categories).flat().includes(value)) {
    return `Category ${value} does not exist`
  }
  return null
}

const isDate = () => (value) => {
  if (new Date(value).toString() === "Invalid Date") {
    return "Invalid date"
  }
  return null
}

function validate(data, schema) {
  const errors = {}
  for (const field in schema) {
    for (const validator of schema[field]) {
      const error = validator(data[field])
      if (error) {
        errors[field] = error
        break
      }
    }
  }
  return errors
}

function validateBody(schema) {
  return (req, res, next) => {
    const data = req.body || {}
    const errors = validate(data, schema)
    if (Object.keys(errors).length > 0) {
      return res.status(422).json({ errors })
    }
    next()
  }
}

const registerSchema = {
  name: [required(), maxLength(100)],
  email: [required(), isEmail()],
  password: [required(), minLength(6)],
}

const loginSchema = {
  email: [required(), isEmail()],
  password: [required(), minLength(6)],
}

const movementSchema = {
  title: [required(), maxLength(100)],
  description: [maxLength(500)],
  category: [required(), isCategory()],
  amountCents: [required(), isPositiveNumber()],
  date: [required(), isDate()],
}

module.exports = {
  validate,
  validateBody,
  required,
  minLength,
  maxLength,
  isEmail,
  registerSchema,
  loginSchema,
  movementSchema,
  isPositiveNumber,
  isCategory,
  isDate,
}
