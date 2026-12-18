import dns from "node:dns";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/user.js";

dotenv.config();
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const run = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Add ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD to .env first");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email });

    if (existing) {
      // This email already has an account: just make it an admin
      await User.updateOne({ email }, { role: "admin" });
      console.log(`Existing user ${email} is now an admin`);
    } else {
      // No account yet: create one with a hashed password
      const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

      await User.create({
        name: ADMIN_NAME,
        email,
        password: hashedPassword,
        role: "admin",
      });

      console.log(`Admin ${email} created`);
    }
  } catch (error) {
    console.error("Seed failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

run();