import express from "express";
import { authorize, protect } from "../middleware/auth.js";
import { Alert } from "../models/Alert.js";
import { Resource } from "../models/Resource.js";
import { SOSRequest } from "../models/SOSRequest.js";
import { Shelter } from "../models/Shelter.js";
import { User } from "../models/User.js";

const router = express.Router();

const formatDateKey = (date) => date.toISOString().slice(0, 10);

const buildDailyTrend = (items, days) => {
  const labels = [];
  const counts = new Map();

  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - index);
    const key = formatDateKey(date);
    labels.push({
      key,
      label: date.toLocaleDateString("en-IN", { month: "short", day: "numeric" })
    });
    counts.set(key, 0);
  }

  items.forEach((item) => {
    const createdAt = new Date(item.createdAt);
    createdAt.setHours(0, 0, 0, 0);
    const key = formatDateKey(createdAt);
    if (counts.has(key)) {
      counts.set(key, counts.get(key) + 1);
    }
  });

  return labels.map(({ key, label }) => ({
    label,
    value: counts.get(key) || 0
  }));
};

const toCountArray = (source) =>
  Object.entries(source)
    .map(([name, value]) => ({ name, value }))
    .sort((left, right) => right.value - left.value);

router.get("/overview", async (_req, res, next) => {
  try {
    const [shelterCount, volunteerCount, resolvedCount, alertCount] = await Promise.all([
      Shelter.countDocuments({}),
      User.countDocuments({ role: "volunteer", availability: true }),
      SOSRequest.countDocuments({
        status: "completed",
        updatedAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }),
      Alert.countDocuments({})
    ]);

    res.json({
      shelterCount,
      volunteerCount,
      resolvedCount,
      alertCount
    });
  } catch (error) {
    next(error);
  }
});

router.get("/admin", protect, authorize("admin"), async (_req, res, next) => {
  try {
    const [shelters, availableVolunteers, alerts, resources, sosItems] =
      await Promise.all([
        Shelter.find(),
        User.countDocuments({ role: "volunteer", availability: true }),
        Alert.find().sort({ createdAt: -1 }).limit(10),
        Resource.find(),
        SOSRequest.find()
          .populate("citizen", "name")
          .populate("assignedVolunteer", "name")
          .sort({ createdAt: -1 })
      ]);

    const activeSOS = sosItems.filter((item) => !["completed", "closed"].includes(item.status)).length;
    const criticalRequests = sosItems.filter(
      (item) => item.priority === "critical" && !["completed", "closed"].includes(item.status)
    ).length;
    const lowResources = resources.filter((resource) => resource.quantity <= resource.threshold).length;

    const occupancy = shelters.length
      ? Math.round(
          (shelters.reduce((total, shelter) => total + (shelter.bedsTotal - shelter.bedsAvailable), 0) /
            shelters.reduce((total, shelter) => total + Math.max(shelter.bedsTotal, 1), 0)) *
            100
        )
      : 0;

    const byType = sosItems.reduce((accumulator, item) => {
      accumulator[item.emergencyType] = (accumulator[item.emergencyType] || 0) + 1;
      return accumulator;
    }, {});

    const statusBreakdown = sosItems.reduce((accumulator, item) => {
      accumulator[item.status] = (accumulator[item.status] || 0) + 1;
      return accumulator;
    }, {});

    const priorityBreakdown = sosItems.reduce((accumulator, item) => {
      accumulator[item.priority] = (accumulator[item.priority] || 0) + 1;
      return accumulator;
    }, {});

    const zoneBreakdown = sosItems.reduce((accumulator, item) => {
      const rawAddress = item.location?.address?.trim();
      const zone = rawAddress ? rawAddress.split(",")[0].trim() : "Unknown";
      accumulator[zone] = (accumulator[zone] || 0) + 1;
      return accumulator;
    }, {});

    const hourlyHeatmapMap = Array.from({ length: 24 }, (_, hour) => ({
      label: `${String(hour).padStart(2, "0")}:00`,
      value: 0
    }));

    sosItems.forEach((item) => {
      const hour = new Date(item.createdAt).getHours();
      hourlyHeatmapMap[hour].value += 1;
    });

    const resolvedItems = sosItems.filter((item) => item.status === "completed");
    const avgRescueTimeMinutes = resolvedItems.length
      ? Math.round(
          resolvedItems.reduce((total, item) => total + (new Date(item.updatedAt) - new Date(item.createdAt)), 0) /
            resolvedItems.length /
            60000
        )
      : 0;

    const resolvedToday = resolvedItems.filter((item) => {
      const completedDate = new Date(item.updatedAt);
      const today = new Date();
      return completedDate.toDateString() === today.toDateString();
    }).length;

    const bedsAvailable = shelters.reduce((total, shelter) => total + (shelter.bedsAvailable || 0), 0);

    const getResourceTotal = (name) =>
      resources
        .filter(
          (resource) =>
            resource.name.toLowerCase().includes(name) ||
            resource.category.toLowerCase().includes(name)
        )
        .reduce((total, resource) => total + resource.quantity, 0);

    const resourceTotals = {
      water: getResourceTotal("water"),
      fuel: getResourceTotal("fuel"),
      food: getResourceTotal("food"),
      medicines: getResourceTotal("medicine"),
      blankets: getResourceTotal("blanket"),
      boats: getResourceTotal("boat")
    };

    const assignedCount = sosItems.filter((item) => item.assignedVolunteer || item.status !== "pending").length;
    const reachedCount = sosItems.filter((item) =>
      ["reached", "completed", "closed"].includes(item.status)
    ).length;
    const resolvedCount = sosItems.filter((item) =>
      ["completed", "closed"].includes(item.status)
    ).length;

    const activityFeed = [
      ...alerts.slice(0, 3).map((alert) => ({
        type: "alert",
        message: `${alert.message} (${alert.affectedArea})`,
        createdAt: alert.createdAt
      })),
      ...sosItems.slice(0, 4).map((item) => ({
        type: "sos",
        message: `SOS ${item.emergencyType} is ${item.status}${item.assignedVolunteer?.name ? ` by ${item.assignedVolunteer.name}` : ""}`,
        createdAt: item.updatedAt
      })),
      ...resources
        .filter((resource) => resource.quantity <= resource.threshold)
        .slice(0, 3)
        .map((resource) => ({
          type: "resource",
          message: `${resource.name} low in ${resource.zone}`,
          createdAt: resource.updatedAt
        })),
      ...shelters
        .filter((shelter) => shelter.status === "full")
        .slice(0, 2)
        .map((shelter) => ({
          type: "shelter",
          message: `${shelter.name} is full`,
          createdAt: shelter.updatedAt
        }))
    ]
      .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
      .slice(0, 8);

    res.json({
      activeSOS,
      criticalRequests,
      availableVolunteers,
      totalShelters: shelters.length,
      shelterOccupancy: occupancy,
      lowResources,
      resolvedToday,
      avgRescueTimeMinutes,
      bedsAvailable,
      resourceTotals,
      sosByType: toCountArray(byType),
      statusBreakdown: toCountArray(statusBreakdown),
      priorityBreakdown: toCountArray(priorityBreakdown),
      zoneBreakdown: toCountArray(zoneBreakdown).slice(0, 8),
      hourlyHeatmap: hourlyHeatmapMap,
      funnel: [
        { label: "SOS Created", value: sosItems.length },
        { label: "Assigned", value: assignedCount },
        { label: "Reached", value: reachedCount },
        { label: "Resolved", value: resolvedCount }
      ],
      rescueTrend: buildDailyTrend(sosItems, 30),
      activityFeed
    });
  } catch (error) {
    next(error);
  }
});

export default router;
