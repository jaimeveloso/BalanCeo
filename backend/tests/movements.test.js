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

const getMovements = (token, query = {}) =>
  request(app).get("/movements").set(bearer(token)).query(query)

const titlesOf = (res) => res.body.data.map((movement) => movement.title)

// Ordered by date, newest first: Doctor, Bus, Payroll, Lunch, Dinner
const seedMovements = [
  { ...validMovement, title: "Dinner", category: "food", amountCents: 2550, date: "2026-01-10" },
  { ...validMovement, title: "Lunch", category: "food", amountCents: 1200, date: "2026-01-20" },
  { ...validMovement, title: "Payroll", category: "payroll", amountCents: 150000, date: "2026-01-31" },
  { ...validMovement, title: "Bus", category: "transport", amountCents: 300, date: "2026-02-05" },
  { ...validMovement, title: "Doctor", category: "health", amountCents: 5000, date: "2026-03-01" },
]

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
    test("Returns an empty page when there are no movements", async () => {
      const res = await getMovements(token)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ data: [], total: 0, page: 1, limit: 10, totalPages: 0 })
    })

    describe("query validation", () => {
      test.each([
        ["a negative page", "page", "-1"],
        ["a page that is zero", "page", "0"],
        ["a page that is not a number", "page", "abc"],
        ["a page with decimals", "page", "1.5"],
        ["a limit that is zero", "limit", "0"],
        ["a negative limit", "limit", "-5"],
        ["a limit with decimals", "limit", "2.5"],
        ["a negative minAmount", "minAmount", "-5"],
        ["a minAmount with decimals", "minAmount", "10.5"],
        ["a maxAmount that is not a number", "maxAmount", "abc"],
        ["an unknown sort", "sort", "hello"],
        ["an unknown category", "category", "pizza"],
        ["a from that is not a date", "from", "hello"],
        ["a to that is not a date", "to", "hello"],
      ])("Rejects %s", async (_case, field, value) => {
        const res = await getMovements(token, { [field]: value })

        expect(res.status).toBe(422)
        expect(Object.keys(res.body.errors)).toEqual([field])
      })

      test.each(["page", "limit", "sort", "category"])("Rejects a repeated %s", async (field) => {
        const values = { page: "1", limit: "2", sort: "asc", category: "food" }
        const res = await request(app)
          .get(`/movements?${field}=${values[field]}&${field}=${values[field]}`)
          .set(bearer(token))

        expect(res.status).toBe(422)
        expect(Object.keys(res.body.errors)).toEqual([field])
      })

      test("Reports every invalid parameter", async () => {
        const res = await getMovements(token, { page: "abc", sort: "hello", from: "hello" })

        expect(res.status).toBe(422)
        expect(Object.keys(res.body.errors).sort()).toEqual(["from", "page", "sort"])
      })

      test("Empty parameters are ignored", async () => {
        const res = await getMovements(token, { page: "", limit: "", category: "", from: "" })

        expect(res.status).toBe(200)
        expect(res.body.page).toBe(1)
        expect(res.body.limit).toBe(10)
      })

      test("Unknown parameters are ignored", async () => {
        const res = await getMovements(token, { foo: "bar" })

        expect(res.status).toBe(200)
      })
    })

    describe("with movements", () => {
      beforeEach(async () => {
        for (const movement of seedMovements) {
          await createMovement(token, movement)
        }
      })

      test("Returns the movements of the user with the default pagination", async () => {
        const res = await getMovements(token)

        expect(res.status).toBe(200)
        expect(res.body.total).toBe(5)
        expect(res.body.page).toBe(1)
        expect(res.body.limit).toBe(10)
        expect(res.body.totalPages).toBe(1)
        expect(res.body.data).toHaveLength(5)
      })

      describe("sorting", () => {
        test("Newest first by default", async () => {
          const res = await getMovements(token)

          expect(titlesOf(res)).toEqual(["Doctor", "Bus", "Payroll", "Lunch", "Dinner"])
        })

        test("sort=asc returns the oldest first", async () => {
          const res = await getMovements(token, { sort: "asc" })

          expect(titlesOf(res)).toEqual(["Dinner", "Lunch", "Payroll", "Bus", "Doctor"])
        })

        test("sort=desc returns the newest first", async () => {
          const res = await getMovements(token, { sort: "desc" })

          expect(titlesOf(res)).toEqual(["Doctor", "Bus", "Payroll", "Lunch", "Dinner"])
        })
      })

      describe("pagination", () => {
        test("limit sets the size of the page", async () => {
          const res = await getMovements(token, { limit: 2 })

          expect(titlesOf(res)).toEqual(["Doctor", "Bus"])
          expect(res.body.total).toBe(5)
          expect(res.body.limit).toBe(2)
          expect(res.body.totalPages).toBe(3)
        })

        test("page returns the following movements without repeating any", async () => {
          const second = await getMovements(token, { limit: 2, page: 2 })
          const third = await getMovements(token, { limit: 2, page: 3 })

          expect(titlesOf(second)).toEqual(["Payroll", "Lunch"])
          expect(second.body.page).toBe(2)
          expect(titlesOf(third)).toEqual(["Dinner"])
        })

        test("A page beyond the last one is empty", async () => {
          const res = await getMovements(token, { limit: 2, page: 99 })

          expect(res.status).toBe(200)
          expect(res.body.data).toEqual([])
          expect(res.body.total).toBe(5)
        })

        test("limit is capped at the maximum", async () => {
          const res = await getMovements(token, { limit: 999 })

          expect(res.body.limit).toBe(50)
        })

        test("Movements with the same date are not repeated between pages", async () => {
          await Movement.deleteMany({})
          for (const title of ["A", "B", "C", "D"]) {
            await createMovement(token, { ...validMovement, title, date: "2026-01-15" })
          }
          const first = await getMovements(token, { limit: 2, page: 1 })
          const second = await getMovements(token, { limit: 2, page: 2 })
          const ids = [...first.body.data, ...second.body.data].map((movement) => movement._id)

          expect(new Set(ids).size).toBe(4)
        })
      })

      describe("filters", () => {
        test("category", async () => {
          const res = await getMovements(token, { category: "food" })

          expect(titlesOf(res)).toEqual(["Lunch", "Dinner"])
          expect(res.body.total).toBe(2)
        })

        test("minAmount includes the limit", async () => {
          const res = await getMovements(token, { minAmount: 2550 })

          expect(titlesOf(res)).toEqual(["Doctor", "Payroll", "Dinner"])
        })

        test("maxAmount includes the limit", async () => {
          const res = await getMovements(token, { maxAmount: 1200 })

          expect(titlesOf(res)).toEqual(["Bus", "Lunch"])
        })

        test("minAmount and maxAmount together", async () => {
          const res = await getMovements(token, { minAmount: 1200, maxAmount: 2550 })

          expect(titlesOf(res)).toEqual(["Lunch", "Dinner"])
        })

        test("from includes the date", async () => {
          const res = await getMovements(token, { from: "2026-01-31" })

          expect(titlesOf(res)).toEqual(["Doctor", "Bus", "Payroll"])
        })

        test("to includes the date", async () => {
          const res = await getMovements(token, { to: "2026-01-31" })

          expect(titlesOf(res)).toEqual(["Payroll", "Lunch", "Dinner"])
        })

        test("from and to together", async () => {
          const res = await getMovements(token, { from: "2026-01-15", to: "2026-01-31" })

          expect(titlesOf(res)).toEqual(["Payroll", "Lunch"])
        })

        test("Combined filters", async () => {
          const res = await getMovements(token, {
            category: "food",
            minAmount: 2000,
            from: "2026-01-01",
            to: "2026-01-31",
          })

          expect(titlesOf(res)).toEqual(["Dinner"])
          expect(res.body.total).toBe(1)
        })

        test("Filters without results return an empty page", async () => {
          const res = await getMovements(token, { category: "health", maxAmount: 100 })

          expect(res.status).toBe(200)
          expect(res.body).toEqual({ data: [], total: 0, page: 1, limit: 10, totalPages: 0 })
        })

        test("total and totalPages count the filtered movements", async () => {
          const res = await getMovements(token, { category: "food", limit: 1 })

          expect(res.body.data).toHaveLength(1)
          expect(res.body.total).toBe(2)
          expect(res.body.totalPages).toBe(2)
        })
      })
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
      expect(res.body.data).toEqual([])
      expect(res.body.total).toBe(0)
    })

    test("Filters and pagination only count the movements of the user", async () => {
      await createMovement(otherToken, { ...validMovement, title: "Other lunch" })
      const res = await getMovements(otherToken, { category: "food", limit: 1 })

      expect(titlesOf(res)).toEqual(["Other lunch"])
      expect(res.body.total).toBe(1)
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
