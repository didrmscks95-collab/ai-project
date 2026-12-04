
/**
 * AI Sports Prediction Analytics
 * Data Validation Module
 *
 * Version: 1.0.0
 *
 * Required Google Sheets tabs:
 * 1. Predictions
 * 2. Results
 *
 * Output:
 * 3. Validation_Log
 */

const VALIDATION_CONFIG = {
  PREDICTIONS_SHEET: "Predictions",
  RESULTS_SHEET: "Results",
  LOG_SHEET: "Validation_Log",

  VALID_STATUSES: [
    "PENDING",
    "WON",
    "LOST",
    "VOID",
    "PUSH"
  ],

  VALID_MATCH_STATUSES: [
    "SCHEDULED",
    "COMPLETED",
    "CANCELLED",
    "POSTPONED",
    "ABANDONED"
  ],

  VALID_PREDICTION_TYPES: [
    "1X2",
    "MONEYLINE",
    "HANDICAP",
    "OVER_UNDER",
    "BOTH_TEAMS_SCORE",
    "CORRECT_SCORE"
  ],

  VALID_OUTCOMES: [
    "HOME_WIN",
    "DRAW",
    "AWAY_WIN",
    "OVER",
    "UNDER",
    "YES",
    "NO"
  ]
};


/**
 * Adds a custom menu to Google Sheets.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Sports Analytics")
    .addItem("Run Data Validation", "validateSportsData")
    .addToUi();
}


/**
 * Main validation function.
 */
function validateSportsData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const predictionSheet = ss.getSheetByName(
    VALIDATION_CONFIG.PREDICTIONS_SHEET
  );

  const resultSheet = ss.getSheetByName(
    VALIDATION_CONFIG.RESULTS_SHEET
  );

  if (!predictionSheet || !resultSheet) {
    throw new Error(
      "Required sheets not found. " +
      "Create Predictions and Results sheets first."
    );
  }

  const predictions = readSheetData(predictionSheet);
  const results = readSheetData(resultSheet);

  const issues = [];

  if (!validateHeaders(
    predictions.headers,
    [
      "prediction_id",
      "match_id",
      "prediction_date",
      "match_date",
      "sport",
      "league",
      "home_team",
      "away_team",
      "prediction_type",
      "predicted_outcome",
      "odds",
      "status"
    ],
    "Predictions",
    issues
  )) {
    writeValidationLog(ss, issues);
    return;
  }

  if (!validateHeaders(
    results.headers,
    [
      "match_id",
      "match_date",
      "home_team",
      "away_team",
      "home_score",
      "away_score",
      "match_status",
      "result"
    ],
    "Results",
    issues
  )) {
    writeValidationLog(ss, issues);
    return;
  }

  const resultMap = new Map();

  // Validate and index match results.
  results.rows.forEach((row, index) => {
    const rowNumber = index + 2;

    validateMatchResult(
      row,
      rowNumber,
      resultMap,
      issues
    );
  });

  const predictionIds = new Set();

  // Validate individual predictions.
  predictions.rows.forEach((row, index) => {
    const rowNumber = index + 2;

    validatePrediction(
      row,
      rowNumber,
      predictionIds,
      resultMap,
      issues
    );
  });

  writeValidationLog(ss, issues);

  const summary = {
    totalPredictions: predictions.rows.length,
    totalResults: results.rows.length,
    totalIssues: issues.length,
    errors: issues.filter(
      item => item.severity === "ERROR"
    ).length,
    warnings: issues.filter(
      item => item.severity === "WARNING"
    ).length
  };

  Logger.log(
    JSON.stringify(summary, null, 2)
  );

  ss.toast(
    "Validation completed. " +
    "Errors: " + summary.errors +
    ", Warnings: " + summary.warnings,
    "Sports Analytics",
    8
  );

  return summary;
}


/**
 * Reads spreadsheet data and converts it into objects.
 */
function readSheetData(sheet) {
  const values = sheet.getDataRange().getValues();

  if (values.length === 0) {
    return {
      headers: [],
      rows: []
    };
  }

  const headers = values[0].map(
    value => String(value).trim()
  );

  const rows = values
    .slice(1)
    .filter(row =>
      row.some(value => value !== "")
    )
    .map(row => {
      const object = {};

      headers.forEach((header, index) => {
        object[header] = row[index];
      });

      return object;
    });

  return {
    headers: headers,
    rows: rows
  };
}


/**
 * Checks required column names.
 */
function validateHeaders(
  actualHeaders,
  requiredHeaders,
  sheetName,
  issues
) {
  const missing = requiredHeaders.filter(
    header => !actualHeaders.includes(header)
  );

  missing.forEach(header => {
    addIssue(
      issues,
      "ERROR",
      sheetName,
      1,
      header,
      "Required column is missing."
    );
  });

  return missing.length === 0;
}


/**
 * Validates match result records.
 */
function validateMatchResult(
  row,
  rowNumber,
  resultMap,
  issues
) {
  const matchId = normalize(row.match_id);
  const status = normalize(row.match_status);
  const homeTeam = normalize(row.home_team);
  const awayTeam = normalize(row.away_team);

  if (!matchId) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "match_id",
      "Match ID is required."
    );
    return;
  }

  if (resultMap.has(matchId)) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "match_id",
      "Duplicate match ID: " + matchId
    );
  } else {
    resultMap.set(matchId, row);
  }

  if (!homeTeam || !awayTeam) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "teams",
      "Home team and away team are required."
    );
  }

  if (homeTeam && awayTeam && homeTeam === awayTeam) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "teams",
      "Home and away teams cannot be identical."
    );
  }

  if (
    !VALIDATION_CONFIG.VALID_MATCH_STATUSES.includes(status)
  ) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "match_status",
      "Invalid match status: " + status
    );
    return;
  }

  if (!isValidDate(row.match_date)) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "match_date",
      "Invalid match date."
    );
  }

  if (status === "COMPLETED") {
    const homeScore = Number(row.home_score);
    const awayScore = Number(row.away_score);

    if (
      row.home_score === "" ||
      row.away_score === "" ||
      !Number.isInteger(homeScore) ||
      !Number.isInteger(awayScore) ||
      homeScore < 0 ||
      awayScore < 0
    ) {
      addIssue(
        issues, "ERROR", "Results",
        rowNumber, "score",
        "Completed matches require valid non-negative integer scores."
      );
      return;
    }

    const expectedResult =
      homeScore > awayScore ? "HOME_WIN" :
      homeScore < awayScore ? "AWAY_WIN" :
      "DRAW";

    if (normalize(row.result) !== expectedResult) {
      addIssue(
        issues, "ERROR", "Results",
        rowNumber, "result",
        "Result does not match the recorded scores. Expected: " +
        expectedResult
      );
    }

  } else if (
    row.home_score !== "" ||
    row.away_score !== "" ||
    row.result !== ""
  ) {
    addIssue(
      issues, "ERROR", "Results",
      rowNumber, "score",
      "Uncompleted matches must not contain final scores or results."
    );
  }
}


/**
 * Validates prediction records.
 */
function validatePrediction(
  row,
  rowNumber,
  predictionIds,
  resultMap,
  issues
) {
  const predictionId = normalize(row.prediction_id);
  const matchId = normalize(row.match_id);
  const status = normalize(row.status);
  const predictionType = normalize(row.prediction_type);
  const outcome = normalize(row.predicted_outcome);

  if (!predictionId) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "prediction_id",
      "Prediction ID is required."
    );
  } else if (predictionIds.has(predictionId)) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "prediction_id",
      "Duplicate prediction ID: " + predictionId
    );
  } else {
    predictionIds.add(predictionId);
  }

  if (!matchId) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "match_id",
      "Match ID is required."
    );
    return;
  }

  if (
    !VALIDATION_CONFIG.VALID_STATUSES.includes(status)
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "status",
      "Invalid prediction status: " + status
    );
  }

  if (
    !VALIDATION_CONFIG.VALID_PREDICTION_TYPES.includes(
      predictionType
    )
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "prediction_type",
      "Unsupported prediction type: " + predictionType
    );
  }

  if (!isValidDate(row.prediction_date)) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "prediction_date",
      "Invalid prediction date."
    );
  }

  if (!isValidDate(row.match_date)) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "match_date",
      "Invalid match date."
    );
  }

  if (
    isValidDate(row.prediction_date) &&
    isValidDate(row.match_date) &&
    new Date(row.prediction_date).getTime() >
    new Date(row.match_date).getTime()
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "prediction_date",
      "Prediction cannot be recorded after match start."
    );
  }

  const odds = Number(row.odds);

  if (
    row.odds === "" ||
    !Number.isFinite(odds) ||
    odds <= 1
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "odds",
      "Odds must be a valid number greater than 1.00."
    );
  }

  if (row.confidence !== "" && row.confidence != null) {
    const confidence = Number(row.confidence);

    if (
      !Number.isFinite(confidence) ||
      confidence < 0 ||
      confidence > 1
    ) {
      addIssue(
        issues, "ERROR", "Predictions",
        rowNumber, "confidence",
        "Confidence must be between 0 and 1."
      );
    }
  }

  if (
    predictionType === "1X2" ||
    predictionType === "MONEYLINE"
  ) {
    if (
      !["HOME_WIN", "DRAW", "AWAY_WIN"].includes(outcome)
    ) {
      addIssue(
        issues, "ERROR", "Predictions",
        rowNumber, "predicted_outcome",
        "Invalid outcome for " + predictionType
      );
    }
  } else if (
    predictionType === "OVER_UNDER" &&
    !["OVER", "UNDER"].includes(outcome)
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "predicted_outcome",
      "OVER_UNDER requires OVER or UNDER."
    );
  } else if (
    predictionType === "BOTH_TEAMS_SCORE" &&
    !["YES", "NO"].includes(outcome)
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "predicted_outcome",
      "BOTH_TEAMS_SCORE requires YES or NO."
    );
  }

  const result = resultMap.get(matchId);

  if (!result) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "match_id",
      "No matching match result found: " + matchId
    );
    return;
  }

  if (
    normalize(row.home_team) !== normalize(result.home_team) ||
    normalize(row.away_team) !== normalize(result.away_team)
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "teams",
      "Prediction teams do not match the result record."
    );
  }

  if (
    isValidDate(row.match_date) &&
    isValidDate(result.match_date) &&
    new Date(row.match_date).getTime() !==
    new Date(result.match_date).getTime()
  ) {
    addIssue(
      issues, "WARNING", "Predictions",
      rowNumber, "match_date",
      "Prediction and result match dates differ."
    );
  }

  const matchStatus = normalize(result.match_status);

  if (status === "PENDING" && matchStatus !== "SCHEDULED" &&
      matchStatus !== "POSTPONED") {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "status",
      "PENDING status is inconsistent with match status: " +
      matchStatus
    );
  }

  if (status === "VOID" && matchStatus !== "CANCELLED" &&
      matchStatus !== "ABANDONED") {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "status",
      "VOID status requires a cancelled or abandoned match."
    );
  }

  if (
    (status === "WON" || status === "LOST") &&
    matchStatus !== "COMPLETED"
  ) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "status",
      "Settled prediction requires a completed match."
    );
    return;
  }

  if (
    matchStatus === "COMPLETED" &&
    (status === "WON" || status === "LOST")
  ) {
    validateSettlement(
      row,
      result,
      rowNumber,
      issues
    );
  }
}


/**
 * Checks prediction status against actual match result.
 *
 * Currently supports 1X2 and MONEYLINE.
 * Other prediction categories require dedicated settlement rules.
 */
function validateSettlement(
  prediction,
  result,
  rowNumber,
  issues
) {
  const type = normalize(prediction.prediction_type);

  if (type !== "1X2" && type !== "MONEYLINE") {
    addIssue(
      issues, "WARNING", "Predictions",
      rowNumber, "settlement",
      "Automatic settlement verification is not yet implemented for " +
      type
    );
    return;
  }

  const homeScore = Number(result.home_score);
  const awayScore = Number(result.away_score);

  const actualOutcome =
    homeScore > awayScore ? "HOME_WIN" :
    homeScore < awayScore ? "AWAY_WIN" :
    "DRAW";

  const predictedOutcome = normalize(
    prediction.predicted_outcome
  );

  const expectedStatus =
    predictedOutcome === actualOutcome ? "WON" : "LOST";

  if (normalize(prediction.status) !== expectedStatus) {
    addIssue(
      issues, "ERROR", "Predictions",
      rowNumber, "status",
      "Settlement mismatch. Expected: " + expectedStatus +
      ", Actual: " + normalize(prediction.status)
    );
  }
}


/**
 * Writes validation issues into the log sheet.
 */
function writeValidationLog(ss, issues) {
  let sheet = ss.getSheetByName(
    VALIDATION_CONFIG.LOG_SHEET
  );

  if (!sheet) {
    sheet = ss.insertSheet(
      VALIDATION_CONFIG.LOG_SHEET
    );
  }

  sheet.clearContents();

  const headers = [
    "timestamp",
    "severity",
    "sheet",
    "row",
    "field",
    "message"
  ];

  sheet.getRange(1, 1, 1, headers.length)
    .setValues([headers]);

  if (issues.length > 0) {
    const timestamp = new Date();

    const values = issues.map(issue => [
      timestamp,
      issue.severity,
      issue.sheet,
      issue.row,
      issue.field,
      issue.message
    ]);

    sheet.getRange(
      2, 1, values.length, headers.length
    ).setValues(values);
  }

  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);
}


/**
 * Adds an issue to the validation report.
 */
function addIssue(
  issues,
  severity,
  sheet,
  row,
  field,
  message
) {
  issues.push({
    severity: severity,
    sheet: sheet,
    row: row,
    field: field,
    message: message
  });
}


/**
 * Normalizes values for comparison.
 */
function normalize(value) {
  return String(value == null ? "" : value)
    .trim()
    .toUpperCase();
}


/**
 * Validates date values.
 */
function isValidDate(value) {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return false;
  }

  const date = value instanceof Date
    ? value
    : new Date(value);

  return !isNaN(date.getTime());
}
