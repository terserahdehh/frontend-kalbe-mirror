/**
 * @jest-environment node
 */
import { POST } from "@/app/api/save-to-db/route"

// ✅ Set once for all tests
const mockBase = "http://mock-django"
process.env.DJANGO_BASE_URL = mockBase

describe("POST /api/save-to-db", () => {
  beforeEach(() => {
    // ✅ Reset mock fetch before each test
    global.fetch = jest.fn()
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  it("✅ should return success response when Django returns ok", async () => {
    const mockData = { id: 42 }

    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    })

    const req = new Request("http://localhost/api/save-to-db", {
      method: "POST",
      body: JSON.stringify({ name: "dataset1", source_json: { a: 1 } }),
    })

    const res = await POST(req)
    const json = await res.json()

    expect(global.fetch).toHaveBeenCalledWith(
      `${mockBase}/save-to-database/create/`,
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "dataset1",
          source_json: { a: 1 },
        }),
      })
    )

    expect(res.status).toBe(200)
    expect(json).toEqual(mockData)
  })

  it("❌ should handle Django returning error response", async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => "Bad Request",
    })

    const req = new Request("http://localhost/api/save-to-db", {
      method: "POST",
      body: JSON.stringify({ name: "failcase", source_json: {} }),
    })

    const res = await POST(req)
    const json = await res.json()

    expect(global.fetch).toHaveBeenCalledTimes(1)
    expect(res.status).toBe(400)
    expect(json).toEqual({ error: "Bad Request" })
  })

  it("❌ should handle thrown exception", async () => {
    ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error("Network down"))

    const req = new Request("http://localhost/api/save-to-db", {
      method: "POST",
      body: JSON.stringify({ name: "crashcase", source_json: {} }),
    })

    const res = await POST(req)
    const json = await res.json()

    expect(global.fetch).toHaveBeenCalledTimes(1)
    expect(res.status).toBe(500)
    expect(json.error).toContain("Network down")
  })
})
