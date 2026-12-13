# MisconceptMap (MERN)

GATE CS practice that tells you **why** you got a question wrong.

Every wrong option in the question bank is tagged with a named misconception (for example "A relation has only one candidate key"). When you pick it, the app names the wrong belief and explains it, tracks your mastery of each concept, and chooses the next question from your weakest concept or the one where a misconception just showed up.

This is a MongoDB, Express, React and Node rebuild of the practice loop from my MisconceptMap project (the original uses FastAPI and PostgreSQL). The question and concept content in `backend/content/` is reused from it; all application code in this repository is new.

## Problem

When students get a practice question wrong, most platforms only show the right answer. The student never finds out which wrong idea led them there, so the same mistake comes back in the exam. Question banks also serve questions in a fixed order, regardless of what the student already knows or has not yet learned.

## Features

* **Accounts:** sign up and log in with JWT; passwords hashed with bcrypt
* **Question bank:** 3 subjects (Databases, Data Structures and Algorithms, Operating Systems), 60 concepts, 57 questions and 82 named misconceptions, loaded from YAML on server start
* **All three GATE question types:** MCQ (one answer), MSQ (all correct options, no partial marks) and NAT (numeric answer within a range)
* **Misconception feedback:** a wrong option shows the misconception it reflects, with an explanation, followed by the worked solution
* **Mastery per concept:** Bayesian Knowledge Tracing updates the chance that you know each concept after every answer
* **Prerequisites:** a concept unlocks when its prerequisites reach 60 percent mastery; it counts as mastered at 85 percent
* **Adaptive next question:** concepts with an active misconception come first, then your weakest unlocked concept. Within a concept, unseen questions come first, then ones you got wrong, closest to your level
* **Concept map:** every concept with its state (locked, unlocked, mastered), mastery and prerequisites
* **My misconceptions:** each misconception you have shown, how often and when; it clears when you later answer that concept correctly
* **Dashboard:** questions answered, accuracy, concepts mastered, active misconceptions, weakest concepts
* **Questions never leak answers:** the API strips correct flags and misconception tags before sending a question; grading happens on the server

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), React Router, Axios, react-markdown with KaTeX for math |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose |
| Validation | Zod on every request; content validation on load |
| Auth | JSON Web Tokens, bcryptjs |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```
React (Vite)  --->  Express REST API  --->  MongoDB
  pages               routes -> validate -> controllers -> models
  api (axios)                               services (pure logic: BKT, grading, selection)
  context (auth)      content/*.yaml -> seedContent (validated, upserted on start)
```

```
backend/
  content/            concept graphs and questions (YAML)
  src/
    app.js            Express app, no DB connection, so tests can import it
    server.js         connects to MongoDB, loads content, starts the server
    models/           User, Subject, Concept, Misconception, Question, Attempt, Mastery
    services/
      bkt.js          Bayesian Knowledge Tracing update
      grading.js      grades MCQ, MSQ, NAT; strips answers from questions
      selector.js     concept states, next concept, next question, misconception summary
    controllers/      auth and learning request handlers
    validators/       Zod schemas
    middleware/       auth (JWT), validate, error handler
    routes/
    utils/            seedContent (loads and checks YAML), ApiError, asyncHandler, token
  tests/
frontend/
  src/
    pages/            Login/Register, Dashboard, Practice, Concept Map, My Misconceptions
    components/       Layout, Markdown (with math), SubjectPicker, ProgressBar, Alert
    api/              axios client with token interceptor
    context/          AuthContext
```

### Data model

* **Concept:** slug, subject, name, difficulty, prerequisites (concept slugs)
* **Misconception:** slug, concept, title, explanation
* **Question:** key, subject, concept, type (MCQ, MSQ, NAT), stem, options (each option may point to a misconception), NAT answer range, explanation
* **Attempt:** one per answer, with the options chosen, whether it was correct, which misconceptions it showed, and mastery before and after
* **Mastery:** one per user and concept, holding the current probability of knowing it. Unique index on (user, concept)

### How mastery works (BKT)

Each concept starts at 0.2. After an answer, Bayes' rule updates the estimate, allowing for a 10 percent chance of a slip (knows it, still wrong) and a chance of a lucky guess (25 percent for MCQ, 10 percent for MSQ, 5 percent for NAT). Then a 15 percent learning chance is added for having practised. So a correct NAT answer counts for more than a correct MCQ, and four correct MCQs in a row take a new concept to mastery.

### Prerequisites without questions

Some concepts in the graph have no questions yet. If they still counted as prerequisites, the concepts after them could never unlock, so a prerequisite only blocks when it has questions to practise.

### Content checks

On every start the loader checks the YAML before writing anything: unknown concepts or misconceptions, prerequisite cycles, an MCQ without exactly one correct answer, an MSQ without any correct answer, a NAT without a range, and a correct option tagged with a misconception. If anything is wrong the server does not start and lists the problems.

## API

All routes except register, login and health need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in, returns token |
| GET / PUT | `/api/auth/me` | Current user / update name |
| GET | `/api/subjects` | Subjects with your mastery summary |
| GET | `/api/subjects/:code/concepts` | Concepts of a subject with state and mastery |
| GET | `/api/practice/next?subject=DBMS&skip=<key>` | Next question for you (no answers included) |
| POST | `/api/practice/answer` | Submit `{ questionKey, selected: [..] }` or `{ questionKey, value }` |
| GET | `/api/misconceptions` | Misconceptions you have shown |
| GET | `/api/dashboard` | Dashboard summary |

## Setup

Requirements: Node.js 20 or later and a MongoDB database (MongoDB Atlas free tier or a local install).

```bash
git clone <repo-url>
cd misconceptmap-mern

# Backend
cd backend
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev               # http://localhost:5000, loads the question bank on start

# Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

`backend/.env`

| Name | Example | Purpose |
|---|---|---|
| PORT | 5000 | API port |
| MONGO_URI | mongodb+srv://... | MongoDB connection string |
| JWT_SECRET | any long random string | Signs login tokens |
| JWT_EXPIRES_IN | 7d | Token lifetime |
| CLIENT_URL | http://localhost:5173 | Allowed CORS origin(s), comma separated |

`frontend/.env`: `VITE_API_URL=http://localhost:5000/api`

## Testing

```bash
cd backend
npm test
```

* `bkt.test.js`: mastery updates, including a hand calculated value
* `grading.test.js`: MCQ, MSQ and NAT grading, invalid answers, and that questions hide their answers
* `selector.test.js`: prerequisites and unlocking, choosing the next concept and question, misconception clearing
* `content.test.js`: the real question bank loads and is consistent
* `validation.test.js`: bad input, malformed JSON, missing or invalid token, unknown routes
* `api.test.js`: the full flow against an in-memory MongoDB (sign up, practise, wrong answer records a misconception and steers the next question, NAT grading, dashboard). The first run downloads a MongoDB binary.

## Screenshots

**Wrong answer:** the explanation is shown and mastery for the concept drops.

![Practice, wrong answer](docs/screenshots/practice-wrong-answer.png)

**Adaptive next question:** the app returns to a concept where a misconception showed up, and a correct answer raises mastery.

![Practice, adaptive next question](docs/screenshots/practice-adaptive-next.png)

## AI Development Experience (Code0)

<!-- Fill in from your own notes. For each task: what you asked Code0, how it helped, what you checked or changed yourself, and the outcome. -->

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

## Bugs found and fixed

* Unknown `/api/...` URLs returned 401 instead of 404, because the router mounted at `/api` used a router level auth guard. Fixed by applying the guard per route; covered by `validation.test.js`.

## Known limitations

* An answer only updates mastery of the question's main concept, not the other concepts listed in `also`
* A misconception is linked to the concept of the question where it appeared, which can differ from the concept it is filed under in the content
* BKT parameters are fixed for every concept rather than fitted from data
* The question bank is small (57 questions), so a student can run out of unseen questions in a concept and will then see repeats
* The token is stored in localStorage, which is simple but less safe than an httpOnly cookie
* No admin screen for editing questions; content is edited in YAML
