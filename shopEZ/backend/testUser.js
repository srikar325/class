import dns from "node:dns";
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "./models/user.js";

dotenv.config();
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected");

    const user = await User.create({
      name: "Test User1",
      email: "TEST1@Example.com",
      password: "test123",
    });

    console.log("User saved:");
    console.log(user);
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

run();