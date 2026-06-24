import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { connectDB } from "../config/db.js";
import { Alert } from "../models/Alert.js";
import { DangerZone } from "../models/DangerZone.js";
import { Resource } from "../models/Resource.js";
import { Shelter } from "../models/Shelter.js";
import { SOSRequest } from "../models/SOSRequest.js";
import { User } from "../models/User.js";

dotenv.config();

const demoPassword = process.env.DEMO_USER_PASSWORD || "Demo@12345";
const demoDomain = "@demo.resqnet.local";
const shouldReset = process.argv.includes("--reset");
const demoUserEmailRegex = /@demo\.resqnet\.local$/;

const baseLocation = { lat: 25.5941, lng: 85.1376 };

const offsetLocation = (latOffset, lngOffset) => ({
  lat: Number((baseLocation.lat + latOffset).toFixed(6)),
  lng: Number((baseLocation.lng + lngOffset).toFixed(6))
});

const hoursAgo = (value) => new Date(Date.now() - value * 60 * 60 * 1000);
const daysAgo = (value) => new Date(Date.now() - value * 24 * 60 * 60 * 1000);

const citizenProfiles = [
  ["Aman Kumar", "Patna City Riverside", 0.012, 0.018],
  ["Riya Sinha", "Kankarbagh", 0.026, -0.021],
  ["Neha Verma", "Rajendra Nagar", -0.018, 0.014],
  ["Sahil Raj", "Boring Road", 0.008, -0.026],
  ["Pooja Singh", "Danapur", -0.036, -0.041],
  ["Rahul Jha", "Gandhi Maidan", 0.004, 0.007],
  ["Ankit Das", "Ashok Rajpath", 0.017, 0.023],
  ["Sneha Kumari", "Patliputra Colony", -0.015, -0.019],
  ["Vikash Gupta", "Kurji", -0.021, -0.013],
  ["Sonia Mishra", "Phulwari Sharif", -0.045, 0.008]
];

const volunteerProfiles = [
  ["Rahul Singh", "Response Hub North", 0.016, 0.009],
  ["Priya Anand", "Response Hub East", 0.028, 0.018],
  ["Deepak Kumar", "Response Hub West", -0.018, -0.026],
  ["Meera Jha", "Response Hub South", -0.032, 0.004],
  ["Arjun Patel", "Marine Rescue Unit", 0.014, -0.015],
  ["Nisha Ali", "Medical Relief Unit", -0.007, 0.026]
];

const shelterSeed = [
  {
    name: "Demo Shelter Patna High School",
    location: { ...offsetLocation(0.011, 0.01), address: "Patna High School, Patna" },
    bedsTotal: 180,
    bedsAvailable: 54,
    foodAvailable: true,
    medicalSupport: true,
    phone: "9000000001",
    status: "open"
  },
  {
    name: "Demo Shelter Gandhi Indoor Hall",
    location: { ...offsetLocation(0.003, 0.016), address: "Gandhi Indoor Hall, Patna" },
    bedsTotal: 240,
    bedsAvailable: 0,
    foodAvailable: true,
    medicalSupport: true,
    phone: "9000000002",
    status: "full"
  },
  {
    name: "Demo Shelter Danapur Camp",
    location: { ...offsetLocation(-0.04, -0.035), address: "Danapur Relief Camp" },
    bedsTotal: 120,
    bedsAvailable: 37,
    foodAvailable: true,
    medicalSupport: false,
    phone: "9000000003",
    status: "open"
  },
  {
    name: "Demo Shelter Rajendra Nagar School",
    location: { ...offsetLocation(-0.013, 0.018), address: "Rajendra Nagar School" },
    bedsTotal: 90,
    bedsAvailable: 24,
    foodAvailable: true,
    medicalSupport: false,
    phone: "9000000004",
    status: "open"
  },
  {
    name: "Demo Shelter Phulwari Community Hall",
    location: { ...offsetLocation(-0.048, 0.012), address: "Phulwari Community Hall" },
    bedsTotal: 140,
    bedsAvailable: 68,
    foodAvailable: false,
    medicalSupport: true,
    phone: "9000000005",
    status: "open"
  }
];

const zoneSeed = [
  {
    type: "flood",
    severity: "critical",
    radiusKm: 2.4,
    location: { ...offsetLocation(0.01, 0.019), label: "River embankment breach" },
    description: "Demo: Rising river water reported near the eastern embankment."
  },
  {
    type: "flood",
    severity: "high",
    radiusKm: 1.8,
    location: { ...offsetLocation(-0.036, -0.039), label: "Danapur low-lying zone" },
    description: "Demo: Low-lying roads waterlogged after heavy rainfall."
  },
  {
    type: "fire",
    severity: "medium",
    radiusKm: 0.9,
    location: { ...offsetLocation(0.004, 0.008), label: "Market transformer line" },
    description: "Demo: Electrical fire risk in a dense market block."
  },
  {
    type: "earthquake",
    severity: "low",
    radiusKm: 1.1,
    location: { ...offsetLocation(0.025, -0.017), label: "Minor structural inspection" },
    description: "Demo: Post-tremor inspection underway in older buildings."
  }
];

const resourceSeed = [
  { name: "Demo Water Units", category: "water", quantity: 5281, threshold: 900, zone: "Central", unit: "units" },
  { name: "Demo Food Packs", category: "food", quantity: 2430, threshold: 450, zone: "Central", unit: "packs" },
  { name: "Demo Medicines", category: "medical", quantity: 923, threshold: 180, zone: "Medical Hub", unit: "kits" },
  { name: "Demo Blankets", category: "relief", quantity: 1220, threshold: 250, zone: "North Camp", unit: "blankets" },
  { name: "Demo Boats", category: "transport", quantity: 17, threshold: 6, zone: "River Unit", unit: "boats" },
  { name: "Demo Fuel", category: "transport", quantity: 611, threshold: 120, zone: "Transport Yard", unit: "litres" },
  { name: "Demo Ambulances", category: "medical", quantity: 9, threshold: 4, zone: "Central", unit: "vehicles" }
];

const alertSeed = [
  ["Demo: Flood warning issued for low-lying river zones", "Patna Riverside", "critical", ["app", "sms"]],
  ["Demo: Heavy rainfall expected in the next two hours", "Patna Metro", "warning", ["app"]],
  ["Demo: Bridge traffic restricted for emergency access", "Bypass Corridor", "warning", ["app"]],
  ["Demo: Medical triage point opened near Gandhi Maidan", "Central Zone", "info", ["app", "email"]]
];

const sosSeed = [
  ["flood", "Water entered the ground floor and elderly residents are stranded.", 4, true, 0.011, 0.019, "Riverside Lane, Patna", "critical", "pending", null, 3],
  ["medical", "Need medical assistance for a child with breathing difficulty.", 2, true, -0.014, 0.02, "Rajendra Nagar Block C", "high", "accepted", 12, 1],
  ["flood", "Three people trapped on rooftop after fast water rise.", 3, false, -0.038, -0.036, "Danapur Lowland Sector 2", "critical", "on_the_way", 9, 0],
  ["fire", "Small warehouse fire spreading to adjacent houses.", 6, true, 0.006, 0.01, "Market Road", "high", "reached", 6, 0],
  ["earthquake", "Building cracks reported and residents need evacuation help.", 9, false, 0.024, -0.018, "Kankarbagh Block 4", "medium", "completed", 18, 2],
  ["cyclone", "Roof sheets blown off and communication tower unstable.", 5, false, -0.032, 0.004, "Phulwari Edge", "high", "completed", 15, 4],
  ["medical", "Pregnant woman needs transport to shelter clinic.", 1, true, -0.021, -0.013, "Kurji Relief Point", "high", "accepted", 7, 1],
  ["flood", "Need boat support for family with two children.", 5, false, 0.018, 0.021, "Ashok Rajpath Stretch", "high", "pending", null, 5],
  ["other", "Food and drinking water exhausted in apartment block.", 8, false, 0.007, -0.024, "Boring Road Sector 8", "medium", "closed", 20, 6],
  ["flood", "Ground evacuation completed but one person is missing.", 7, true, 0.002, 0.008, "Gandhi Maidan Camp Fringe", "critical", "completed", 10, 1],
  ["medical", "Senior citizen needs insulin delivery urgently.", 1, true, -0.044, 0.01, "Phulwari Sharif", "medium", "pending", null, 0],
  ["fire", "Transformer sparks near school shelter gate.", 2, false, 0.012, 0.011, "Patna High School Gate", "medium", "completed", 8, 7]
];

const buildDemoUsers = async () => {
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const citizens = citizenProfiles.map(([name, address, latOffset, lngOffset], index) => ({
    name,
    email: `citizen${index + 1}${demoDomain}`,
    phone: `91000000${String(index + 1).padStart(2, "0")}`,
    password: passwordHash,
    role: "citizen",
    address,
    location: offsetLocation(latOffset, lngOffset),
    availability: false
  }));

  const volunteers = volunteerProfiles.map(([name, address, latOffset, lngOffset], index) => ({
    name,
    email: `volunteer${index + 1}${demoDomain}`,
    phone: `92000000${String(index + 1).padStart(2, "0")}`,
    password: passwordHash,
    role: "volunteer",
    address,
    location: offsetLocation(latOffset, lngOffset),
    availability: true
  }));

  await User.deleteMany({ email: { $regex: demoUserEmailRegex } });

  const createdUsers = await User.insertMany([...citizens, ...volunteers]);
  return {
    citizens: createdUsers.filter((user) => user.role === "citizen"),
    volunteers: createdUsers.filter((user) => user.role === "volunteer")
  };
};

const buildDemoSos = (citizens, volunteers) =>
  sosSeed.map(
    ([
      emergencyType,
      message,
      peopleStuck,
      injured,
      latOffset,
      lngOffset,
      address,
      priority,
      status,
      etaMinutes,
      ageInDays
    ], index) => {
      const createdAt = daysAgo(ageInDays);
      const assignedVolunteer =
        status === "pending" || status === "closed" ? null : volunteers[index % volunteers.length]._id;

      return {
        citizen: citizens[index % citizens.length]._id,
        assignedVolunteer,
        emergencyType,
        message: `Demo: ${message}`,
        peopleStuck,
        injured,
        location: {
          ...offsetLocation(latOffset, lngOffset),
          address
        },
        priority,
        status,
        etaMinutes,
        createdAt,
        updatedAt: status === "completed" || status === "closed" ? hoursAgo(index + 2) : createdAt
      };
    }
  );

const seedDemoData = async () => {
  await connectDB();
  const existingDemoUsers = await User.find({ email: { $regex: demoUserEmailRegex } }).select("_id");
  const existingDemoUserIds = existingDemoUsers.map((user) => user._id);

  if (shouldReset) {
    await Promise.all([
      SOSRequest.deleteMany({}),
      Alert.deleteMany({}),
      DangerZone.deleteMany({}),
      Shelter.deleteMany({}),
      Resource.deleteMany({})
    ]);
  } else {
    await Promise.all([
      SOSRequest.deleteMany({
        $or: [
          { citizen: { $in: existingDemoUserIds } },
          { assignedVolunteer: { $in: existingDemoUserIds } },
          { message: { $regex: /^Demo:/ } }
        ]
      }),
      Alert.deleteMany({ message: { $regex: /^Demo:/ } }),
      DangerZone.deleteMany({ description: { $regex: /^Demo:/ } }),
      Shelter.deleteMany({ name: { $regex: "^Demo " } }),
      Resource.deleteMany({ name: { $regex: "^Demo " } })
    ]);
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  let adminUser = null;

  if (adminEmail) {
    adminUser = await User.findOne({ email: adminEmail });
  }

  if (!adminUser) {
    adminUser = await User.findOne({ role: "admin" });
  }

  if (!adminUser) {
    throw new Error("Create an admin first with `npm run seed:admin --workspace backend`.");
  }

  const { citizens, volunteers } = await buildDemoUsers();

  const shelters = await Shelter.insertMany(
    shelterSeed.map((item, index) => ({
      ...item,
      createdAt: daysAgo(index + 1),
      updatedAt: hoursAgo(index + 4)
    }))
  );

  const zones = await DangerZone.insertMany(
    zoneSeed.map((item, index) => ({
      ...item,
      createdAt: daysAgo(index + 2),
      updatedAt: hoursAgo(index + 6)
    }))
  );

  const resources = await Resource.insertMany(
    resourceSeed.map((item, index) => ({
      ...item,
      createdAt: daysAgo(index + 1),
      updatedAt: hoursAgo(index + 3)
    }))
  );

  const alerts = await Alert.insertMany(
    alertSeed.map(([message, affectedArea, priority, channels], index) => ({
      message,
      affectedArea,
      priority,
      channels,
      createdBy: adminUser._id,
      createdAt: hoursAgo(index * 6 + 1),
      updatedAt: hoursAgo(index * 6 + 1)
    }))
  );

  const sosRequests = await SOSRequest.insertMany(buildDemoSos(citizens, volunteers));

  const volunteerTaskMap = new Map();
  sosRequests.forEach((request) => {
    if (request.assignedVolunteer && !["completed", "closed"].includes(request.status)) {
      volunteerTaskMap.set(request.assignedVolunteer.toString(), request._id);
    }
  });

  await Promise.all(
    volunteers.map((volunteer) =>
      User.findByIdAndUpdate(volunteer._id, {
        availability: !volunteerTaskMap.has(volunteer._id.toString()),
        currentTask: volunteerTaskMap.get(volunteer._id.toString()) || null
      })
    )
  );

  console.log("Demo data seeded successfully.");
  console.log(`Mode: ${shouldReset ? "full reset" : "demo-only refresh"}`);
  console.log(`Citizens: ${citizens.length}`);
  console.log(`Volunteers: ${volunteers.length}`);
  console.log(`Shelters: ${shelters.length}`);
  console.log(`Danger zones: ${zones.length}`);
  console.log(`Resources: ${resources.length}`);
  console.log(`Alerts: ${alerts.length}`);
  console.log(`SOS requests: ${sosRequests.length}`);
  console.log(`Demo user password: ${demoPassword}`);

  process.exit(0);
};

seedDemoData().catch((error) => {
  console.error(error);
  process.exit(1);
});
