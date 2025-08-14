const mongoose = require("mongoose");

let bidCounter = 0;

const bidSchema = new mongoose.Schema({
  bidId: { type: String, unique: true },
  bidName: String,
  tenderId: String,
  source: {
    type: String,
    enum: [
      "GEM Portal",
      "IREPS",
      "Central Govt NIC",
      "State Govt NIC",
      "Others",
    ],
  },
  location: String,
  emdStatus: { type: String, enum: ["Exempted", "Not Exempted"] },
  tenderValue: Number,
  lastDate: Date,
  remarks: String,
  value: Number,
  category: String,
  deadline: Date,
  status: {
    type: String,
    enum: ["open", "awarded", "completed"],
    default: "open",
  },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  requestedEdits: { type: Boolean, default: false },
});

bidSchema.pre("save", async function (next) {
  if (!this.bidId) {
    const count = await mongoose.model("Bid").countDocuments();
    this.bidId = `QC${(count + 1).toString().padStart(5, "0")}`;
  }
  next();
});

module.exports = mongoose.model("Bid", bidSchema);
