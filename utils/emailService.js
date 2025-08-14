const nodemailer = require("nodemailer");
const Bid = require("../models/Bid");
const User = require("../models/User");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASS,
  },
});

exports.sendDeadlineEmails = async () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const nextDay = new Date(tomorrow);
  nextDay.setDate(nextDay.getDate() + 1);

  const bids = await Bid.find({
    deadline: { $gte: tomorrow, $lt: nextDay },
  }).populate("userId");

  const adminEmails = (await User.find({ role: "admin" })).map((u) => u.email);

  for (const bid of bids) {
    const userEmail = bid.userId.email;
    const subject = `Reminder: Bid ${bid.bidId} Deadline Tomorrow`;
    const message = `The bid with title "${bid.title}" is due tomorrow.`;

    await transporter.sendMail({
      from: process.env.EMAIL,
      to: userEmail,
      subject,
      text: message,
    });

    for (const adminEmail of adminEmails) {
      await transporter.sendMail({
        from: process.env.EMAIL,
        to: adminEmail,
        subject,
        text: message,
      });
    }
  }
};
