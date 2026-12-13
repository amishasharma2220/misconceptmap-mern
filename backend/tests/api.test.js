import request from "supertest";
import app from "../src/app.js";
import Question from "../src/models/Question.js";
import Concept from "../src/models/Concept.js";
import { startDB, stopDB, clearUserData } from "./helpers/db.js";

// 120 s because the first run may download the MongoDB binary
beforeAll(startDB, 120000);
afterAll(stopDB);
afterEach(clearUserData);

async function signup(email = "amisha@test.com") {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Amisha", email, password: "password123" });
  return { Authorization: `Bearer ${res.body.token}` };
}

describe("auth", () => {
  test("register, login and fetch profile", async () => {
    const reg = await request(app)
      .post("/api/auth/register")
      .send({ name: "Amisha", email: "Amisha@Test.com", password: "password123" });
    expect(reg.status).toBe(201);
    expect(reg.body.user.email).toBe("amisha@test.com");
    expect(reg.body.user.password).toBeUndefined();

    const login = await request(app).post("/api/auth/login").send({ email: "amisha@test.com", password: "password123" });
    expect(login.status).toBe(200);

    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${login.body.token}`);
    expect(me.body.user.name).toBe("Amisha");
  });

  test("duplicate email gives 409 and wrong password gives 401", async () => {
    await signup();
    const dup = await request(app).post("/api/auth/register").send({ name: "XY", email: "amisha@test.com", password: "password123" });
    expect(dup.status).toBe(409);
    const bad = await request(app).post("/api/auth/login").send({ email: "amisha@test.com", password: "wrongpass1" });
    expect(bad.status).toBe(401);
  });
});

describe("practice loop", () => {
  test("subjects list shows all three subjects", async () => {
    const auth = await signup();
    const res = await request(app).get("/api/subjects").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.subjects.map((s) => s.code).sort()).toEqual(["DBMS", "DSA", "OS"]);
  });

  test("next question never leaks the answer", async () => {
    const auth = await signup();
    const res = await request(app).get("/api/practice/next?subject=dbms").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.question.key).toBeTruthy();
    expect(JSON.stringify(res.body.question)).not.toMatch(/"correct"|misconception|answerMin/);
  });

  test("a wrong option records its misconception and lowers mastery", async () => {
    const auth = await signup();
    // use a starter concept (no prerequisites) so it is unlocked for a new user
    const starters = await Concept.find({ prereqs: { $size: 0 } }).distinct("slug");
    const q = await Question.findOne({ type: "MCQ", concept: { $in: starters }, options: { $elemMatch: { misconception: { $type: "string" } } } }).lean();
    const wrong = q.options.findIndex((o) => o.misconception);

    const res = await request(app).post("/api/practice/answer").set(auth).send({ questionKey: q.key, selected: [wrong] });
    expect(res.status).toBe(200);
    expect(res.body.correct).toBe(false);
    expect(res.body.misconceptions[0].slug).toBe(q.options[wrong].misconception);
    expect(res.body.mastery.after).toBeLessThan(res.body.mastery.before);

    const mine = await request(app).get("/api/misconceptions").set(auth);
    expect(mine.body.misconceptions[0]).toMatchObject({ slug: q.options[wrong].misconception, active: true, hits: 1 });

    // the next question should go after that misconception's concept
    const next = await request(app).get(`/api/practice/next?subject=${q.subject}&skip=${q.key}`).set(auth);
    expect(next.body.reason).toBe("misconception");
  });

  test("a correct answer raises mastery and shows on the dashboard", async () => {
    const auth = await signup();
    const q = await Question.findOne({ type: "MCQ" }).lean();
    const right = q.options.findIndex((o) => o.correct);

    const res = await request(app).post("/api/practice/answer").set(auth).send({ questionKey: q.key, selected: [right] });
    expect(res.body.correct).toBe(true);
    expect(res.body.mastery.after).toBeGreaterThan(res.body.mastery.before);

    const dash = await request(app).get("/api/dashboard").set(auth);
    expect(dash.body).toMatchObject({ attempts: 1, accuracy: 100 });
  });

  test("NAT answers are graded by range", async () => {
    const auth = await signup();
    const q = await Question.findOne({ type: "NAT" }).lean();
    const res = await request(app).post("/api/practice/answer").set(auth).send({ questionKey: q.key, value: q.answerMin });
    expect(res.body.correct).toBe(true);
  });

  test("bad answers are rejected with 400 or 404", async () => {
    const auth = await signup();
    const mcq = await Question.findOne({ type: "MCQ" }).lean();
    const twoPicks = await request(app).post("/api/practice/answer").set(auth).send({ questionKey: mcq.key, selected: [0, 1] });
    expect(twoPicks.status).toBe(400);
    const missing = await request(app).post("/api/practice/answer").set(auth).send({ questionKey: "nope-999", selected: [0] });
    expect(missing.status).toBe(404);
    const unknownSubject = await request(app).get("/api/practice/next?subject=XYZ").set(auth);
    expect(unknownSubject.status).toBe(404);
  });
});
