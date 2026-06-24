import dotenv from "dotenv";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";

dotenv.config();

const createAdmin = async () => {
  await connectDB();

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before running seed:admin");
  }

  const existingAdmin = await User.findOne({ email: adminEmail });

  if (existingAdmin) {
    existingAdmin.role = "admin";
    existingAdmin.password = adminPassword;
    await existingAdmin.save();
    console.log(`Updated existing user ${adminEmail} to admin`);
  } else {
    await User.create({
      name: process.env.ADMIN_NAME || "Platform Admin",
      email: adminEmail,
      phone: process.env.ADMIN_PHONE || "0000000000",
      password: adminPassword,
      role: "admin",
      address: process.env.ADMIN_ADDRESS || "Emergency HQ"
    });
    console.log(`Created admin account ${adminEmail}`);
  }

  process.exit(0);
};

createAdmin().catch((error) => {
  console.error(error);
  process.exit(1);
});
