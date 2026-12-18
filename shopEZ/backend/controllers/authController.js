import bcrypt from "bcryptjs";
import User from "../models/user.js";
import generateToken from "../utils/generateToken.js";

// POST /api/auth/signup
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    // 1. Make sure all fields were sent
    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }

    // 2. Check if this email is already registered
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    // 3. Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Save the user (role is always "customer" for signup)
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // 5. Send back safe data (never the password)
    res.status(201).json({
      message: "Signup successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }

    console.error("Signup error:", error.message);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // 1. Make sure both fields were sent
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // 2. Find the user. The password is hidden by default,
    //    so we ask for it with .select("+password")
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    // 3. Same message for "no such user" and "wrong password",
    //    so nobody can find out which emails are registered
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 4. Compare the typed password with the stored hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 5. Create the token and send safe data (never the password)
    const token = generateToken(user._id);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};
// GET /api/auth/me  (protected)
export const getMe = async (req, res) => {
  // req.user was attached by the protect middleware
  res.status(200).json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
};