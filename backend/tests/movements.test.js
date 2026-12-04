const request = require("supertest")
const mongoose = require("mongoose")
const app = require("../src/app")
const User = require("../src/models/User")
const Movement = require("../src/models/Movement")
const { connect, disconnect } = require("../src/db/connection")

const validUser = { name: "Test User", email: "test@test.com", password: "123456" }
const otherUser = { name: "Other User", email: "other@test.com", password: "123456" }

const validMovement = {
  title: "Dinner",
  description: "Dinner with friends",
  category: "food",
  amountCents: 2550,
  date: "2026-01-15",
}

const refreshTokens = () => mongoose.connection.collection("refreshtokens")

const getToken = async (user = validUser) => {
  await request(app).post("/auth/register").send(user)
  const res = await request(app)
    .post("/auth/login")
    .send({ email: user.email, password: user.password })
  return res.body.token
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` })

const createMovement = (token, movement = validMovement) =>
  request(app).post("/movements").set(bearer(token)).send(movement)

const getMovements = (token) => request(app).get("/movements").set(bearer(token))

const getMovement = (token, id) => request(app).get(`/movements/${id}`).set(bearer(token))

const updateMovement = (token, id, changes) =>
  request(app).put(`/movements/${id}`).set(bearer(token)).send(changes)

const deleteMovement = (token, id) => request(app).delete(`/movements/${id}`).set(bearer(token))

describe("Movements", () => {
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

  describe("Authentication", () => {
    const id = new mongoose.Types.ObjectId()

    test.each([
      ["get", "/movements"],
      ["post", "/movements"],
      ["get", `/movements/${id}`],
      ["put", `/movements/${id}`],
      ["delete", `/movements/${id}`],
    ])("%s %s requires a token", async (method, path) => {
      const res = await request(app)[method](path)

      expect(res.status).toBe(401)
    })
  })

  describe("POST /movements", () => {
    test("Movement created successfully", async () => {
      const res = await createMovement(token)

      expect(res.status).toBe(201)
      expect(res.body).toHaveProperty("_id")
      expect(res.body.title).toBe(validMovement.title)
      expect(res.body.description).toBe(validMovement.description)
      expect(res.body.category).toBe("food")
      expect(res.body.type).toBe("expense")
      expect(res.body.amountCents).toBe(2550)
    })

    test("Description is optional", async () => {
      const res = await createMovement(token, { ...validMovement, description: undefined })

      expect(res.status).toBe(201)
    })

    test("Income category sets the type to income", async () => {
      const res = await createMovement(token, { ...validMovement, category: "payroll" })

      expect(res.status).toBe(201)
      expect(res.body.type).toBe("income")
    })

    test("The client cannot choose the type or the owner", async () => {
      const user = await User.findOne({ email: validUser.email })
      const fakeUserId = new mongoose.Types.ObjectId().toString()
      const res = await createMovement(token, {
        ...validMovement,
        type: "income",
        userId: fakeUserId,
      })

      expect(res.status).toBe(201)
      expect(res.body.type).toBe("expense")
      expect(res.body.userId).toBe(user._id.toString())
    })

    test("Missing body", async () => {
      const res = await request(app).post("/movements").set(bearer(token))

      expect(res.status).toBe(422)
      expect(res.body.errors).toHaveProperty("title")
      expect(res.body.errors).toHaveProperty("category")
      expect(res.body.errors).toHaveProperty("amountCents")
      expect(res.body.errors).toHaveProperty("date")
      expect(res.body.errors).not.toHaveProperty("description")
    })

    test.each([
      ["a title that is too long", "title", "a".repeat(101)],
      ["a description that is too long", "description", "a".repeat(501)],
      ["an unknown category", "category", "pizza"],
      ["an amount with decimals", "amountCents", 25.5],
      ["a zero amount", "amountCents", 0],
      ["a negative amount", "amountCents", -100],
      ["an amount sent as a string", "amountCents", "2550"],
      ["a date that is not a date", "date", "hello"],
    ])("Rejects %s", async (_case, field, value) => {
      const res = await createMovement(token, { ...validMovement, [field]: value })

      expect(res.status).toBe(422)
      expect(Object.keys(res.body.errors)).toEqual([field])
      expect(await Movement.countDocuments()).toBe(0)
    })
  })

  describe("GET /movements", () => {
    test("Returns an empty list when there are no movements", async () => {
      const res = await getMovements(token)

      expect(res.status).toBe(200)
      expect(res.body).toEqual([])
    })

    test("Returns the movements of the user", async () => {
      await createMovement(token)
      await createMovement(token, { ...validMovement, title: "Lunch" })
      const res = await getMovements(token)

      expect(res.status).toBe(200)
      expect(res.body.map((movement) => movement.title).sort()).toEqual(["Dinner", "Lunch"])
    })
  })

  describe("GET /movements/:id", () => {
    test("Returns the movement", async () => {
      const { body } = await createMovement(token)
      const res = await getMovement(token, body._id)

      expect(res.status).toBe(200)
      expect(res.body._id).toBe(body._id)
    })

    test("Movement does not exist", async () => {
      const res = await getMovement(token, new mongoose.Types.ObjectId())

      expect(res.status).toBe(404)
    })

    test("Malformed id", async () => {
      const res = await getMovement(token, "not-an-id")

      expect(res.status).toBe(400)
    })
  })

  describe("PUT /movements/:id", () => {
    test("Replaces the movement", async () => {
      const { body } = await createMovement(token)
      const res = await updateMovement(token, body._id, {
        ...validMovement,
        title: "Lunch",
        amountCents: 1200,
      })

      expect(res.status).toBe(200)
      expect(res.body.title).toBe("Lunch")
      expect(res.body.amountCents).toBe(1200)
      expect(res.body.category).toBe(body.category)
      expect(res.body.date).toBe(body.date)
    })

    test("Description is optional and is cleared when omitted", async () => {
      const { body } = await createMovement(token)
      const res = await updateMovement(token, body._id, {
        ...validMovement,
        description: undefined,
      })

      expect(res.status).toBe(200)
      expect(res.body.description).toBeUndefined()
    })

    test("Changing the category also changes the type", async () => {
      const { body } = await createMovement(token)
      const res = await updateMovement(token, body._id, { ...validMovement, category: "payroll" })

      expect(res.status).toBe(200)
      expect(res.body.type).toBe("income")
    })

    test("The owner cannot be changed", async () => {
      const { body } = await createMovement(token)
      const fakeUserId = new mongoose.Types.ObjectId().toString()
      const res = await updateMovement(token, body._id, { ...validMovement, userId: fakeUserId })

      expect(res.status).toBe(200)
      expect(res.body.userId).toBe(body.userId)
    })

    test("Missing body", async () => {
      const { body } = await createMovement(token)
      const res = await request(app).put(`/movements/${body._id}`).set(bearer(token))

      expect(res.status).toBe(422)
      expect(res.body.errors).toHaveProperty("title")
      expect(res.body.errors).toHaveProperty("category")
      expect(res.body.errors).toHaveProperty("amountCents")
      expect(res.body.errors).toHaveProperty("date")
      expect(res.body.errors).not.toHaveProperty("description")
    })

    test.each([
      ["an empty title", "title", ""],
      ["an unknown category", "category", "pizza"],
      ["an amount with decimals", "amountCents", 25.5],
      ["a zero amount", "amountCents", 0],
      ["a date that is not a date", "date", "hello"],
    ])("Rejects %s", async (_case, field, value) => {
      const { body } = await createMovement(token)
      const res = await updateMovement(token, body._id, { ...validMovement, [field]: value })
      const stored = await Movement.findById(body._id)

      expect(res.status).toBe(422)
      expect(Object.keys(res.body.errors)).toEqual([field])
      expect(stored.title).toBe(validMovement.title)
    })

    test("Movement does not exist", async () => {
      const res = await updateMovement(token, new mongoose.Types.ObjectId(), {
        ...validMovement,
        title: "Lunch",
      })

      expect(res.status).toBe(404)
    })
  })

  describe("DELETE /movements/:id", () => {
    test("Deletes the movement", async () => {
      const { body } = await createMovement(token)
      const res = await deleteMovement(token, body._id)

      expect(res.status).toBe(204)
      expect(await Movement.findById(body._id)).toBeNull()
    })

    test("Movement does not exist", async () => {
      const res = await deleteMovement(token, new mongoose.Types.ObjectId())

      expect(res.status).toBe(404)
    })
  })

  describe("Isolation between users", () => {
    let movement
    let otherToken

    beforeEach(async () => {
      movement = (await createMovement(token)).body
      otherToken = await getToken(otherUser)
    })

    test("The list does not include movements of another user", async () => {
      const res = await getMovements(otherToken)

      expect(res.status).toBe(200)
      expect(res.body).toEqual([])
    })

    test("Cannot read a movement of another user", async () => {
      const res = await getMovement(otherToken, movement._id)

      expect(res.status).toBe(404)
    })

    test("Cannot update a movement of another user", async () => {
      const res = await updateMovement(otherToken, movement._id, {
        ...validMovement,
        title: "Hacked",
      })
      const stored = await Movement.findById(movement._id)

      expect(res.status).toBe(404)
      expect(stored.title).toBe(validMovement.title)
    })

    test("Cannot delete a movement of another user", async () => {
      const res = await deleteMovement(otherToken, movement._id)

      expect(res.status).toBe(404)
      expect(await Movement.findById(movement._id)).not.toBeNull()
    })
  })
})
