
/**
 * AI Sports Prediction Analytics
 * Validation Module Tests
 *
 * Version: 1.0.0
 *
 * Test framework: Node.js built-in test
 *
 * Run:
 * node --test tests/validation.test.js
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load Google Apps Script validation code.
const validationPath = path.join(
  __dirname,
  "../scripts/validation.gs"
);

const validationCode = fs.readFileSync(
  validationPath,
  "utf8"
);

const sandbox = {
  Logger: {
    log: () => {}
  },
  SpreadsheetApp: {
    getActiveSpreadsheet: () => ({})
  }
};

vm.runInNewContext(
  validationCode,
  sandbox,
  { filename: validationPath }
);

const {
  validateMatchResult,
  validatePrediction,
  validateSettlement
} = sandbox;


/**
 * Test data factories.
 */
function createResult(overrides = {}) {
  return {
    match_id: "M001",
    match_date: "2026-11-02T20:00:00+09:00",
    home_team: "Arsenal",
    away_team: "Chelsea",
    home_score: 2,
    away_score: 0,
    match_status: "COMPLETED",
    result: "HOME_WIN",
    ...overrides
  };
}

function createPrediction(overrides = {}) {
  return {
    prediction_id: "P001",
    match_id: "M001",
    prediction_date: "2026-11-01T10:00:00+09:00",
    match_date: "2026-11-02T20:00:00+09:00",
    sport: "Football",
    league: "Premier League",
    home_team: "Arsenal",
    away_team: "Chelsea",
    prediction_type: "1X2",
    predicted_outcome: "HOME_WIN",
    odds: 1.75,
    status: "WON",
    confidence: 0.78,
    ...overrides
  };
}


/**
 * Test 1: Duplicate match IDs.
 */
test("Detect duplicate match IDs", () => {
  const issues = [];
  const resultMap = new Map();

  validateMatchResult(
    createResult(),
    2,
    resultMap,
    issues
  );

  validateMatchResult(
    createResult(),
    3,
    resultMap,
    issues
  );

  assert.ok(
    issues.some(issue =>
      issue.message.includes("Duplicate match ID")
    )
  );
});


/**
 * Test 2: Invalid odds.
 */
test("Reject invalid odds", () => {
  const issues = [];

  const prediction = createPrediction({
    odds: 0.95
  });

  const resultMap = new Map([
    ["M001", createResult()]
  ]);

  validatePrediction(
    prediction,
    2,
    new Set(),
    resultMap,
    issues
  );

  assert.ok(
    issues.some(issue =>
      issue.field === "odds" &&
      issue.severity === "ERROR"
    )
  );
});


/**
 * Test 3: Settlement status mismatch.
 */
test("Detect incorrect prediction settlement", () => {
  const issues = [];

  const prediction = createPrediction({
    predicted_outcome: "AWAY_WIN",
    status: "WON"
  });

  const result = createResult({
    home_score: 2,
    away_score: 0
  });

  validateSettlement(
    prediction,
    result,
    2,
    issues
  );

  assert.ok(
    issues.some(issue =>
      issue.message.includes("Settlement mismatch")
    )
  );
});


/**
 * Test 4: Pending prediction remains unsettled.
 */
test("Accept pending prediction for scheduled match", () => {
  const issues = [];

  const prediction = createPrediction({
    status: "PENDING"
  });

  const result = createResult({
    home_score: "",
    away_score: "",
    match_status: "SCHEDULED",
    result: ""
  });

  const resultMap = new Map([
    ["M001", result]
  ]);

  validatePrediction(
    prediction,
    2,
    new Set(),
    resultMap,
    issues
  );

  assert.equal(
    issues.filter(issue =>
      issue.severity === "ERROR"
    ).length,
    0
  );
});


/**
 * Test 5: Cancelled match with VOID prediction.
 */
test("Accept VOID prediction for cancelled match", () => {
  const issues = [];

  const prediction = createPrediction({
    status: "VOID"
  });

  const result = createResult({
    home_score: "",
    away_score: "",
    match_status: "CANCELLED",
    result: ""
  });

  const resultMap = new Map([
    ["M001", result]
  ]);

  validatePrediction(
    prediction,
    2,
    new Set(),
    resultMap,
    issues
  );

  assert.equal(
    issues.filter(issue =>
      issue.severity === "ERROR"
    ).length,
    0
  );
});


/**
 * Test 6: Invalid match result.
 */
test("Detect incorrect final match result", () => {
  const issues = [];
  const resultMap = new Map();

  validateMatchResult(
    createResult({
      home_score: 2,
      away_score: 0,
      result: "AWAY_WIN"
    }),
    2,
    resultMap,
    issues
  );

  assert.ok(
    issues.some(issue =>
      issue.message.includes(
        "Result does not match the recorded scores"
      )
    )
  );
});


/**
 * Test 7: Duplicate prediction IDs.
 */
test("Detect duplicate prediction IDs", () => {
  const issues = [];
  const predictionIds = new Set();

  const resultMap = new Map([
    ["M001", createResult()]
  ]);

  validatePrediction(
    createPrediction(),
    2,
    predictionIds,
    resultMap,
    issues
  );

  validatePrediction(
    createPrediction(),
    3,
    predictionIds,
    resultMap,
    issues
  );

  assert.ok(
    issues.some(issue =>
      issue.message.includes("Duplicate prediction ID")
    )
  );
});


/**
 * Test 8: Prediction recorded after match start.
 */
test("Reject prediction recorded after match start", () => {
  const issues = [];

  const prediction = createPrediction({
    prediction_date: "2026-11-03T10:00:00+09:00"
  });

  const resultMap = new Map([
    ["M001", createResult()]
  ]);

  validatePrediction(
    prediction,
    2,
    new Set(),
    resultMap,
    issues
  );

  assert.ok(
    issues.some(issue =>
      issue.message.includes(
        "Prediction cannot be recorded after match start"
      )
    )
  );
});
