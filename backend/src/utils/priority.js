export const calculatePriority = ({ emergencyType, injured, peopleStuck }) => {
  let score = 0;

  if (["flood", "earthquake", "fire"].includes(emergencyType)) {
    score += 2;
  }

  if (injured) {
    score += 2;
  }

  if (peopleStuck >= 5) {
    score += 2;
  } else if (peopleStuck >= 2) {
    score += 1;
  }

  if (score >= 5) {
    return "critical";
  }

  if (score >= 3) {
    return "high";
  }

  if (score >= 1) {
    return "medium";
  }

  return "low";
};

