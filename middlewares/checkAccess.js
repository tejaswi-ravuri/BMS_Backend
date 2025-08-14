const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Unauthorized - No token provided" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      console.log("JWT Verify Error:", err.message);
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    console.log("Decoded Token:", decoded);
    (req.user = decoded.userId), (req.role = decoded.role);
    next();
  });
};
