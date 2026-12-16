const request = require("supertest")
const mongoose = require("mongoose")
const app = require("../src/app")
const User = require("../src/models/User")
const Movement = require("../src/models/Movement")
const { connect, disconnect } = require("../src/db/connection")

const validUser = { name: "Test User", email: "test@test.com", password: "123456" }
const otherUser = { name: "Other User", email: "other@test.com", password: "123456" }

const refreshTokens = () => mongoose.connection.collection("refreshtokens")

const getToken = async (user = validUser) => {
  await request(app).post("/auth/register").send(user)
  const res = await request(app)
    .post("/auth/login")
    .send({ email: user.email, password: user.password })
  return res.body.token
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` })

const createMovement = (token, movement) =>
  request(app).post("/movements").set(bearer(token)).send(movement)

const getSummary = (token) => request(app).get("/summary").set(bearer(token))

const movement = (title, category, amountCents) => ({
  title,
  category,
  amountCents,
  date: "2026-01-15",
})

describe("Summary", () => {
  let token

  beforeAll(async () => {
    await connect(process.env.MONGODB_TEST_URI)
  }, 10000)

  afterAll(async () => {
    await disconnect()
  })

  beforeEach(async () => {
    await User.deleteMany({})
    await Movement.deleteMany({})
    await refreshTokens().deleteMany({})
    token = await getToken()
  })

  test("GET /summary requires a token", async () => {
    const res = await request(app).get("/summary")

    expect(res.status).toBe(401)
  })

  test("A user without movements gets everything at zero", async () => {
    const res = await getSummary(token)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      incomeCents: 0,
      expenseCents: 0,
      balanceCents: 0,
      expenseByCategory: {},
    })
  })

  test("The figures match the movements", async () => {
    await createMovement(token, movement("Dinner", "food", 2500))
    await createMovement(token, movement("Lunch", "food", 1000))
    await createMovement(token, movement("Doctor", "health", 5000))
    await createMovement(token, movement("Payroll", "payroll", 150000))

    const res = await getSummary(token)

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      incomeCents: 150000,
      expenseCents: 8500,
      balanceCents: 141500,
      expenseByCategory: { food: 3500, health: 5000 },
    })
  })

  test("The balance is negative when the expenses are higher", async () => {
    await createMovement(token, movement("Payroll", "payroll", 1000))
    await createMovement(token, movement("Doctor", "health", 5000))

    const res = await getSummary(token)

    expect(res.body.balanceCents).toBe(-4000)
  })

  test("The summary counts every movement, not only the first page", async () => {
    for (let i = 0; i < 12; i++) {
      await createMovement(token, movement(`Lunch ${i}`, "food", 100))
    }

    const res = await getSummary(token)

    expect(res.body.expenseCents).toBe(1200)
    expect(res.body.expenseByCategory).toEqual({ food: 1200 })
  })

  test("A user cannot see the figures of another user", async () => {
    await createMovement(token, movement("Payroll", "payroll", 150000))
    const otherToken = await getToken(otherUser)
    await createMovement(otherToken, movement("Dinner", "food", 999))

    const mine = await getSummary(token)
    const theirs = await getSummary(otherToken)

    expect(mine.body).toEqual({
      incomeCents: 150000,
      expenseCents: 0,
      balanceCents: 150000,
      expenseByCategory: {},
    })
    expect(theirs.body).toEqual({
      incomeCents: 0,
      expenseCents: 999,
      balanceCents: -999,
      expenseByCategory: { food: 999 },
    })
  })
})
