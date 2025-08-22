const express = require("express");
const router = express.Router();
const checkAccess = require("../middlewares/checkAccess");
const {
  getAllUsers,
  addUser,
  updateUser,
  deleteUser,
  getUserInfo,
} = require("../controllers/userController");

router.use(checkAccess);

router.get("/getUserInfo", getUserInfo);
router.post("/addUser", addUser);
router.get("/getAllUsers", getAllUsers);
router.put("/updateUser/:userId", updateUser);
router.delete("/deleteUser", deleteUser);

module.exports = router;
