const mongoose = require("mongoose");

const connectDb = async () => {
  try {
    const connect = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`DB connected: ${connect.connection.host}`);
  } catch (error) {
    console.error(error.message);
  }
};

module.exports = connectDb;
