import mongoose from "mongoose";

// This function connects our app to MongoDB Atlas
const connectDB = async () => {
  try {
    // mongoose.connect uses the address stored in .env
    const connection = await mongoose.connect(process.env.MONGO_URI);

    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);

    // Stop the app, because it is useless without a database
    process.exit(1);
  }
};

export default connectDB;