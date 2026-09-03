
/*
|--------------------------------------------------------------------------
| STATUS META
|--------------------------------------------------------------------------
*/

export const STATUS_META = {
  ACCEPTED: [
    "status accepted",
    "✓",
    "Solved",
  ],

  WRONG_ANSWER: [
    "status wrong",
    "✕",
    "Wrong Answer",
  ],

  TIME_LIMIT_EXCEEDED: [
    "status tle",
    "◷",
    "Time Limit Exceeded",
  ],

  MEMORY_LIMIT_EXCEEDED: [
    "status mle",
    "◈",
    "Memory Limit Exceeded",
  ],

  RUNTIME_ERROR: [
    "status rte",
    "!",
    "Runtime Error",
  ],

  COMPILATION_ERROR: [
    "status ce",
    "⌘",
    "Compilation Error",
  ],

  PENDING: [
    "status pending",
    "…",
    "Pending",
  ],
};

/*
|--------------------------------------------------------------------------
| NORMALIZE STATUS
|--------------------------------------------------------------------------
*/

export function normalizeStatus(status) {
  return String(status || "PENDING")
    .trim()
    .toUpperCase();
}

/*
|--------------------------------------------------------------------------
| STATUS META
|--------------------------------------------------------------------------
*/

export function statusMeta(status) {
  const normalized = normalizeStatus(status);

  return (
    STATUS_META[normalized] ||
    STATUS_META.PENDING
  );
}

/*
|--------------------------------------------------------------------------
| DIFFICULTY
|--------------------------------------------------------------------------
*/

export function difficultyClass(difficulty) {
  const value = String(
    difficulty || ""
  )
    .trim()
    .toLowerCase();

  return `difficulty ${
    value || "unknown"
  }`;
}

/*
|--------------------------------------------------------------------------
| HUMAN DATE
|--------------------------------------------------------------------------
*/

export function humanDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString();
}

/*
|--------------------------------------------------------------------------
| TOPICS
|--------------------------------------------------------------------------
*/

export function getTopics(problem) {
  const raw =
    problem?.topics ??
    problem?.tags ??
    problem?.topic ??
    "";

  if (Array.isArray(raw)) {
    return raw
      .map(String)
      .map((value) => value.trim())
      .filter(Boolean);
  }

  return String(raw)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

/*
|--------------------------------------------------------------------------
| APPROACHES
|--------------------------------------------------------------------------
*/

export function getApproaches(problem) {
  const raw =
    problem?.approaches ??
    problem?.techniques ??
    problem?.approach ??
    "";

  if (Array.isArray(raw)) {
    return raw
      .map(String)
      .map((value) => value.trim())
      .filter(Boolean);
  }

  return String(raw)
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

/*
|--------------------------------------------------------------------------
| COMPLEXITY ESTIMATION
|--------------------------------------------------------------------------
*/

export function estimateComplexity(
  code,
  language
) {
  const source = String(code || "");
  const lower = source.toLowerCase();

  const loopMatches =
    source.match(
      /\b(for|while)\b/g
    ) || [];

  const loopCount =
    loopMatches.length;

  const sortUsed =
    /\.sort\s*\(|\bsort\s*\(/i.test(
      source
    );

  const mapSetUsed =
    /hashmap|hashset|unordered_map|unordered_set|dict\s*\(|new\s+map|new\s+set|map\s*\(|set\s*\(/i.test(
      lower
    );

  let time = "O(n)";

  let explanation =
    "A single pass through the input is a reasonable estimate from the submitted source.";

  if (loopCount >= 2) {
    time = "Approximately O(n²)";

    explanation =
      "The code contains multiple loop constructs, so the dominant work may grow quadratically.";
  } else if (sortUsed) {
    time = "Approximately O(n log n)";

    explanation =
      "A sorting operation is present, which is commonly O(n log n).";
  } else if (mapSetUsed) {
    time = "O(n) average";

    explanation =
      "The solution uses hash-based lookup structures, which are typically O(1) average per operation.";
  }

  const space = mapSetUsed
    ? "O(n) average"
    : "O(1) auxiliary";

  return {
    time,
    space,
    explanation: `${explanation} Language: ${
      language || "selected language"
    }.`,
  };
}

/*
|--------------------------------------------------------------------------
| SIMPLE CODE FORMATTER
|--------------------------------------------------------------------------
*/

export function formatCode(
  code,
  language
) {
  const source = String(code || "");

  const lines = source
    .replace(/\t/g, "    ")
    .split("\n");

  const output = [];

  let indent = 0;

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      output.push("");
      continue;
    }

    /*
     * Reduce indentation before closing braces.
     */
    if (/^[}\])]/.test(trimmed)) {
      indent = Math.max(
        0,
        indent - 1
      );
    }

    output.push(
      `${"    ".repeat(indent)}${trimmed}`
    );

    /*
     * Count opening/closing braces.
     */
    const opens =
      (
        trimmed.match(
          /[\[{(]/g
        ) || []
      ).length;

    const closes =
      (
        trimmed.match(
          /[\]})]/g
        ) || []
      ).length;

    if (
      opens > closes &&
      !/;\s*$/.test(trimmed)
    ) {
      indent +=
        opens - closes;
    }
  }

  return output.join("\n");
}
