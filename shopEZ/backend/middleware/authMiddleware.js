import jwt from "jsonwebtoken";
import User from "../models/user.js";

// Guard 1: only lets the request continue if it has a valid token
export const protect = async (req, res, next) => {
  try {
    // 1. The token arrives in the header: Authorization: Bearer <token>
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not logged in" });
    }

    const token = header.split(" ")[1];

    // 2. Check that the token is real and not expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Find the user the token belongs to
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // 4. Attach the user to the request so controllers can use it
    req.user = user;

    next(); // continue to the controller
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// Guard 2: only lets the request continue if the user's role is allowed.
// Always use it AFTER protect. Example: authorize("admin")
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Access denied. You are not allowed to do this." });
    }

    next();
  };
};