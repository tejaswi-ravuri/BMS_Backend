const Bid = require("../models/Bid");
const User = require("../models/User");

exports.createBid = async (req, res) => {
  try {
    const {
      name,
      tenderId,
      source,
      location,
      emdStatus,
      tenderValue,
      lastDate,
      remarks,
    } = req.body;

    // Check required fields
    if (
      !name ||
      !tenderId ||
      !source ||
      !location ||
      !emdStatus ||
      !tenderValue ||
      !lastDate ||
      !remarks
    ) {
      return res.status(400).json({ error: "All fields are required." });
    }

    // Validate enums
    const validSources = [
      "GEM Portal",
      "IREPS",
      "Central Govt NIC",
      "State Govt NIC",
      "Others",
    ];
    if (!validSources.includes(source)) {
      return res.status(400).json({ error: "Invalid source of tender." });
    }

    const validEmdStatus = ["Exempted", "Not Exempted"];
    if (!validEmdStatus.includes(emdStatus)) {
      return res.status(400).json({ error: "Invalid EMD status." });
    }

    // Validate tenderValue is a positive number
    if (typeof tenderValue !== "number" && isNaN(Number(tenderValue))) {
      return res.status(400).json({ error: "Tender Value must be a number." });
    }

    // Validate lastDate is a valid date
    if (isNaN(Date.parse(lastDate))) {
      return res.status(400).json({ error: "Invalid last date." });
    }

    // Create new Bid document
    const bid = new Bid({
      bidName: name,
      tenderId,
      source,
      location,
      emdStatus,
      tenderValue: Number(tenderValue),
      lastDate: new Date(lastDate),
      remarks,
      addedBy: req.user,
    });

    await bid.save();

    res.status(201).json(bid);
  } catch (err) {
    console.error("Error creating bid:", err);
    res.status(500).json({ error: "Server error while creating bid." });
  }
};

exports.getAllBids = async (req, res) => {
  try {
    let {
      page = 1,
      limit = 10,
      category,
      startDate,
      endDate,
      minAmount,
      maxAmount,
    } = req.query;

    // Convert page & limit to numbers
    page = parseInt(page);
    limit = parseInt(limit);

    // Build filter object
    let filter = {};

    // Apply category filter if provided
    if (category) {
      filter.category = category;
    }

    // Apply date range filter if provided
    if (startDate || endDate) {
      filter.deadline = {};
      if (startDate) filter.deadline.$gte = new Date(startDate);
      if (endDate) filter.deadline.$lte = new Date(endDate);
    }

    // Apply tender value range filter if provided
    if (minAmount || maxAmount) {
      filter.tenderValue = {};
      if (minAmount) filter.tenderValue.$gte = Number(minAmount);
      if (maxAmount) filter.tenderValue.$lte = Number(maxAmount);
    }

    // If user is not admin, filter only their bids
    if (req.user.role !== "admin") {
      filter.userId = req.user.userId;
    }

    // If no filters at all, remove filter object so it fetches everything
    const isFilterEmpty = Object.keys(filter).length === 0;
    const queryFilter = isFilterEmpty ? {} : filter;

    // Fetch bids with pagination
    const bids = await Bid.find(queryFilter)
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ deadline: 1 });

    // Count total documents for pagination info
    const total = await Bid.countDocuments(queryFilter);

    // If no bids found
    if (!bids.length) {
      return res.status(404).json({ message: "No bids found." });
    }

    res.status(200).json({
      total,
      page,
      totalPages: Math.ceil(total / limit),
      bids,
    });
  } catch (err) {
    console.error("Error fetching bids:", err.message);
    res.status(500).json({
      error: "An error occurred while fetching bids.",
      details: err.message,
    });
  }
};

exports.updateBid = async (req, res) => {
  try {
    const bid = await Bid.findOne({ _id: req.params.id });
    if (!bid) return res.status(404).json({ error: "Bid not found" });

    if (req.user.role !== "admin" && bid.userId.toString() !== req.user.userId)
      return res.status(403).json({ error: "Forbidden" });

    if (req.user.role !== "admin" && bid.status === "awarded") {
      bid.requestedEdits = true;
      return res.json({ message: "Edit request sent for approval" });
    }

    Object.assign(bid, req.body);
    await bid.save();
    res.json(bid);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteBid = async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id);
    if (!bid) return res.status(404).json({ error: "Bid not found" });

    if (req.user.role !== "admin" && bid.userId.toString() !== req.user.userId)
      return res.status(403).json({ error: "Forbidden" });

    await bid.remove();
    res.json({ message: "Bid deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMetrics = async (req, res) => {
  try {
    const totalBids = await Bid.countDocuments();
    const totalValue = await Bid.aggregate([
      { $group: { _id: null, total: { $sum: "$tenderValue" } } },
    ]);
    const totalRevenue = await Bid.aggregate([
      { $match: { status: "awarded" } },
      { $group: { _id: null, revenue: { $sum: "$tenderValue" } } },
    ]);

    res.json({
      totalBids,
      totalValue: totalValue[0]?.total || 0,
      revenue: totalRevenue[0]?.revenue || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
