import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import generateToken from "../utils/generateToken.js";

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.body;

  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, "An account with this email already exists");

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: generateToken(user._id), user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  // Same message for wrong email and wrong password, so emails can't be guessed
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  res.json({ token: generateToken(user._id), user });
}

// GET /api/auth/me
export async function getMe(req, res) {
  res.json({ user: req.user });
}

// PUT /api/auth/me
export async function updateMe(req, res) {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ user: req.user });
}
