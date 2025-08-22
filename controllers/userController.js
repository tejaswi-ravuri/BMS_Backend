const User = require("../models/User");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");

exports.getUserInfo = async (req, res) => {
  try {
    const userId = req.user;
    console.log("user---", req.user); // Extract from JWT middleware
    if (!userId) {
      return res.status(404).json({ error: "User ID is missing" });
    }

    const userInfo = await User.findById(userId).select("-password"); // exclude password
    if (!userInfo) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json(userInfo);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.addUser = async (req, res) => {
  try {
    // Admin check
    if (req.role !== "admin") {
      return res.status(403).json({ error: "Not authorized" });
    }

    const { name, email, phone, password, role } = req.body;

    // Basic validations
    if (!name || !email || !phone || !password || !role) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: "User already exists" });
    }

    // Hash the password for DB storage
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      role,
    });

    await newUser.save();

    // Send email with plain password
    // const transporter = nodemailer.createTransport({
    //   service: "gmail",
    //   auth: {
    //     user: process.env.EMAIL_USER, // your email
    //     pass: process.env.EMAIL_PASS, // your email password or app password
    //   },
    // });

    // const mailOptions = {
    //   from: process.env.EMAIL_USER,
    //   to: email,
    //   subject: "Your account has been created",
    //   html: `
    //     <h2>Welcome to Our Platform</h2>
    //     <p>Dear ${name},</p>
    //     <p>Your account has been created successfully. Below are your login details:</p>
    //     <ul>
    //       <li><strong>Email:</strong> ${email}</li>
    //       <li><strong>Password:</strong> ${password}</li>
    //     </ul>
    //     <p>Please change your password after your first login for security reasons.</p>
    //   `,
    // };

    // await transporter.sendMail(mailOptions);

    res.status(201).json({ message: "User added successfully", user: newUser });
  } catch (error) {
    console.error("Error adding user:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const role = req.role; // assuming this is set by middleware

    if (role !== "admin") {
      return res.status(403).json({ error: "Access denied. Admins only." });
    }

    const users = await User.find({ role: "user" });

    if (!users.length) {
      return res.status(404).json({ message: "No users found." });
    }

    res.status(200).json(users);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ error: "Internal server error." });
  }
};

exports.updateUser = async (req, res) => {
  try {
    console.log("req.body----", req.body);
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    Object.assign(user, req.body);
    await user.save();
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
