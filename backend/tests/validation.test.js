// These requests are rejected before any database call, so no DB is needed.
import request from "supertest";
import app from "../src/app.js";

process.env.JWT_SECRET = "test_secret";

describe("request validation and auth guard", () => {
  test("register rejects a short password", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Amisha", email: "a@test.com", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/at least 8/);
  });

  test("register rejects a bad email", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Amisha", email: "not-an-email", password: "password123" });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe("email");
  });

  test("malformed JSON returns 400, not 500", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not valid JSON/);
  });

  test("protected routes need a token", async () => {
    for (const path of ["/api/subjects", "/api/dashboard", "/api/misconceptions", "/api/practice/next?subject=DBMS"]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
    }
  });

  test("an invalid token is rejected", async () => {
    const res = await request(app).get("/api/dashboard").set("Authorization", "Bearer abc.def.ghi");
    expect(res.status).toBe(401);
  });

  test("unknown routes return 404 JSON", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/Route not found/);
  });

  test("health check works", async () => {
    const res = await request(app).get("/api/health");
    expect(res.body).toEqual({ status: "ok" });
  });
});

