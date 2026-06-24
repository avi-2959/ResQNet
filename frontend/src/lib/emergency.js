export const emergencyTypes = ["flood", "fire", "earthquake", "medical", "cyclone", "other"];

export const liveMapFilters = [
  "all current events",
  "fire",
  "earthquake",
  "flood",
  "cyclone",
  "medical",
  "critical sos",
  "drought",
  "shelters",
  "heatmap"
];

export const humanizeLabel = (value = "") =>
  value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

export const getZoneRisk = (count) => {
  if (count >= 6) {
    return "Critical";
  }

  if (count >= 4) {
    return "High";
  }

  if (count >= 2) {
    return "Medium";
  }

  return "Low";
};

export const getStatusStepIndex = (status) => {
  const steps = ["accepted", "on_the_way", "reached", "completed"];
  return steps.indexOf(status);
};

export const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });

export const formatTime = (value) =>
  new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
