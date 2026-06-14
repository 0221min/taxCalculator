const mongoose = require("mongoose");

const DailyRecordSchema = new mongoose.Schema(
  {
    dateKey: {
      type: String,
      required: true,
      unique: true,
    },
    recordDate: {
      type: Date,
      required: true,
    },
    salesAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    purchaseAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    expenseAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    memo: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("DailyRecord", DailyRecordSchema);
