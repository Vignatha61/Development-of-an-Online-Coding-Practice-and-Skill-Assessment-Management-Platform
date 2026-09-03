const REWARD_KEY = "CodeVignexa-rewards";

export function acceptedSubmissions(submissions = []) {
  return submissions.filter((s) => String(s.status || "").toUpperCase() === "ACCEPTED");
}

export function solvedProblemIds(submissions = []) {
  return new Set(acceptedSubmissions(submissions).map((s) => Number(s.problemId)));
}

export function uniqueSolvedCount(submissions = []) {
  return solvedProblemIds(submissions).size;
}

export function getAcceptedDates(submissions = []) {
  return [...new Set(
    acceptedSubmissions(submissions)
      .map((s) => s.submittedAt)
      .filter(Boolean)
      .map((v) => new Date(v))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map((d) => {
        d.setHours(0, 0, 0, 0);
        return d.toISOString().slice(0, 10);
      })
  )].sort().reverse();
}

export function calculateStreak(submissions = []) {
  const dates = new Set(getAcceptedDates(submissions));
  if (!dates.size) return { current: 0, best: 0, activeToday: false };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = today.toISOString().slice(0, 10);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  let cursor = dates.has(todayKey) ? today : dates.has(yesterdayKey) ? yesterday : null;
  let current = 0;
  while (cursor) {
    const key = cursor.toISOString().slice(0, 10);
    if (!dates.has(key)) break;
    current += 1;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 1);
  }

  const sorted = [...dates].sort();
  let best = sorted.length ? 1 : 0;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const a = new Date(`${sorted[i - 1]}T00:00:00`);
    const b = new Date(`${sorted[i]}T00:00:00`);
    const diff = Math.round((b - a) / 86400000);
    run = diff === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }

  return { current, best, activeToday: dates.has(todayKey) };
}

export function getRewardSnapshot(submissions = []) {
  const solved = uniqueSolvedCount(submissions);
  const accepted = acceptedSubmissions(submissions);
  const xp = solved * 10;
  const milestones = [
    [1, "First Solve", "Completed your first coding challenge."],
    [5, "Problem Solver", "Completed 5 unique problems."],
    [10, "Consistent Coder", "Completed 10 unique problems."],
    [25, "Algorithm Builder", "Completed 25 unique problems."],
    [50, "Challenge Master", "Completed 50 unique problems."]
  ];
  const unlocked = milestones.filter(([count]) => solved >= count);
  const next = milestones.find(([count]) => solved < count);
  return { solved, accepted: accepted.length, xp, unlocked, next, totalMilestones: milestones.length };
}

export function recordReward(userId, problemId, title) {
  const key = `${REWARD_KEY}-${userId || "guest"}`;
  const current = JSON.parse(localStorage.getItem(key) || "[]");
  if (current.some((r) => Number(r.problemId) === Number(problemId))) return false;
  current.unshift({ problemId: Number(problemId), title, awardedAt: new Date().toISOString(), xp: 10 });
  localStorage.setItem(key, JSON.stringify(current.slice(0, 100)));
  return true;
}
