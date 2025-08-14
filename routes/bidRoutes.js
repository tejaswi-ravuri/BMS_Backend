const express = require("express");
const router = express.Router();
const checkAccess = require("../middlewares/checkAccess");
const {
  createBid,
  getAllBids,
  updateBid,
  deleteBid,
  getMetrics,
} = require("../controllers/bidController");

router.use(checkAccess);

router.post("/createBid", createBid);
router.get("/getAllBids", getAllBids);
router.put("/updateBid", updateBid);
router.delete("/deleteBid", deleteBid);
router.get("/getMetrics", getMetrics);

module.exports = router;
