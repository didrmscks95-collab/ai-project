
/**
 * AI Sports Prediction Analytics
 * Statistical Analysis Engine
 *
 * Version: 1.0.0
 *
 * Input:
 * Predictions
 *
 * Output:
 * Statistics_Overall
 * Statistics_Sport
 * Statistics_League
 * Statistics_Type
 * Statistics_Month
 */

const STATISTICS_CONFIG = {
  PREDICTIONS_SHEET: "Predictions",

  OUTPUT_SHEETS: {
    OVERALL: "Statistics_Overall",
    SPORT: "Statistics_Sport",
    LEAGUE: "Statistics_League",
    TYPE: "Statistics_Type",
    MONTH: "Statistics_Month"
  },

  SETTLED_STATUSES: ["WON", "LOST"],

  CONFIDENCE_LEVEL_Z: 1.96,

  DEFAULT_STAKE: 1
};


/**
 * Main statistics calculation.
 */
function runStatisticsAnalysis() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const sheet = ss.getSheetByName(
    STATISTICS_CONFIG.PREDICTIONS_SHEET
  );

  if (!sheet) {
    throw new Error("Predictions sheet not found.");
  }

  const records = readStatisticsData(sheet);

  const requiredFields = [
    "prediction_id",
    "prediction_date",
    "sport",
    "league",
    "prediction_type",
    "odds",
    "status"
  ];

  requiredFields.forEach(field => {
    if (!records.headers.includes(field)) {
      throw new Error(
        "Missing required column: " + field
      );
    }
  });

  const settled = records.rows.filter(row =>
    STATISTICS_CONFIG.SETTLED_STATUSES.includes(
      normalizeStatisticsValue(row.status)
    )
  );

  const overall = calculateMetrics(settled);

  const sportStats = groupAndCalculate(
    settled,
    "sport"
  );

  const leagueStats = groupAndCalculate(
    settled,
    "league"
  );

  const typeStats = groupAndCalculate(
    settled,
    "prediction_type"
  );

  const monthStats = groupAndCalculate(
    settled,
    "prediction_month"
  );

  const summary = {
    totalRecords: records.rows.length,
    settledRecords: settled.length,
    pendingRecords: countStatus(records.rows, "PENDING"),
    voidRecords: countStatus(records.rows, "VOID"),
    pushRecords: countStatus(records.rows, "PUSH"),
    overall: overall
  };

  writeStatisticsSheet(
    ss,
    STATISTICS_CONFIG.OUTPUT_SHEETS.OVERALL,
    [overall],
    true,
    summary
  );

  writeStatisticsSheet(
    ss,
    STATISTICS_CONFIG.OUTPUT_SHEETS.SPORT,
    sportStats
  );

  writeStatisticsSheet(
    ss,
    STATISTICS_CONFIG.OUTPUT_SHEETS.LEAGUE,
    leagueStats
  );

  writeStatisticsSheet(
    ss,
    STATISTICS_CONFIG.OUTPUT_SHEETS.TYPE,
    typeStats
  );

  writeStatisticsSheet(
    ss,
    STATISTICS_CONFIG.OUTPUT_SHEETS.MONTH,
    monthStats
  );

  Logger.log(JSON.stringify(summary, null, 2));

  ss.toast(
    "Statistics analysis completed.",
    "Sports Analytics",
    8
  );

  return summary;
}


/**
 * Read prediction data.
 */
function readStatisticsData(sheet) {
  const values = sheet.getDataRange().getValues();

  if (values.length < 2) {
    return {
      headers: values.length ? values[0] : [],
      rows: []
    };
  }

  const headers = values[0].map(value =>
    String(value).trim()
  );

  const rows = values.slice(1)
    .filter(row =>
      row.some(value => value !== "")
    )
    .map(row => {
      const record = {};

      headers.forEach((header, index) => {
        record[header] = row[index];
      });

      const date = record.prediction_date;

      record.prediction_month = isValidStatisticsDate(date)
        ? Utilities.formatDate(
            new Date(date),
            Session.getScriptTimeZone(),
            "yyyy-MM"
          )
        : "UNKNOWN";

      return record;
    });

  return {
    headers: headers,
    rows: rows
  };
}


/**
 * Calculate statistical metrics.
 *
 * WON and LOST only.
 * One unit of stake per prediction.
 */
function calculateMetrics(records) {
  const wins = records.filter(row =>
    normalizeStatisticsValue(row.status) === "WON"
  );

  const losses = records.filter(row =>
    normalizeStatisticsValue(row.status) === "LOST"
  );

  const total = wins.length + losses.length;

  const totalStake =
    total * STATISTICS_CONFIG.DEFAULT_STAKE;

  const profit = wins.reduce((sum, row) => {
    return sum +
      (Number(row.odds) - 1) *
      STATISTICS_CONFIG.DEFAULT_STAKE;
  }, 0) - losses.length * STATISTICS_CONFIG.DEFAULT_STAKE;

  const odds = records
    .map(row => Number(row.odds))
    .filter(value =>
      Number.isFinite(value) && value > 1
    );

  const averageOdds = odds.length
    ? odds.reduce((sum, value) => sum + value, 0) /
      odds.length
    : 0;

  const accuracy = total
    ? wins.length / total
    : 0;

  const roi = totalStake
    ? profit / totalStake
    : 0;

  const interval = calculateWilsonInterval(
    wins.length,
    total
  );

  return {
    total: total,
    wins: wins.length,
    losses: losses.length,
    accuracy: accuracy,
    confidenceLower: interval.lower,
    confidenceUpper: interval.upper,
    averageOdds: averageOdds,
    profit: profit,
    totalStake: totalStake,
    roi: roi
  };
}


/**
 * Group records by a specified field.
 */
function groupAndCalculate(records, field) {
  const groups = {};

  records.forEach(row => {
    const key = String(
      row[field] == null || row[field] === ""
        ? "UNKNOWN"
        : row[field]
    );

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(row);
  });

  return Object.keys(groups)
    .sort()
    .map(key => {
      const metrics = calculateMetrics(groups[key]);

      return {
        category: key,
        ...metrics
      };
    });
}


/**
 * Wilson Score 95% confidence interval.
 */
function calculateWilsonInterval(wins, total) {
  if (total === 0) {
    return {
      lower: 0,
      upper: 0
    };
  }

  const z = STATISTICS_CONFIG.CONFIDENCE_LEVEL_Z;
  const p = wins / total;
  const z2 = z * z;

  const denominator = 1 + z2 / total;

  const center = (
    p + z2 / (2 * total)
  ) / denominator;

  const margin = (
    z * Math.sqrt(
      (p * (1 - p) / total) +
      (z2 / (4 * total * total))
    )
  ) / denominator;

  return {
    lower: Math.max(0, center - margin),
    upper: Math.min(1, center + margin)
  };
}


/**
 * Count records by status.
 */
function countStatus(records, status) {
  return records.filter(row =>
    normalizeStatisticsValue(row.status) === status
  ).length;
}


/**
 * Write output to a Google Sheets tab.
 */
function writeStatisticsSheet(
  ss,
  sheetName,
  statistics,
  isOverall,
  summary
) {
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }

  sheet.clearContents();

  const headers = isOverall
    ? [
        "total_settled",
        "wins",
        "losses",
        "accuracy",
        "confidence_lower_95",
        "confidence_upper_95",
        "average_odds",
        "profit",
        "total_stake",
        "ROI"
      ]
    : [
        "category",
        "total_settled",
        "wins",
        "losses",
        "accuracy",
        "confidence_lower_95",
        "confidence_upper_95",
        "average_odds",
        "profit",
        "total_stake",
        "ROI"
      ];

  const values = statistics.map(item => {
    const common = [
      item.total,
      item.wins,
      item.losses,
      item.accuracy,
      item.confidenceLower,
      item.confidenceUpper,
      item.averageOdds,
      item.profit,
      item.totalStake,
      item.roi
    ];

    return isOverall
      ? common
      : [item.category, ...common];
  });

  if (isOverall && summary) {
    sheet.getRange(1, 1, 1, 2).setValues([
      ["Metric", "Value"]
    ]);

    sheet.getRange(2, 1, 5, 2).setValues([
      ["Total Predictions", summary.totalRecords],
      ["Settled Predictions", summary.settledRecords],
      ["Pending Predictions", summary.pendingRecords],
      ["Void Predictions", summary.voidRecords],
      ["Push Predictions", summary.pushRecords]
    ]);

    sheet.getRange(8, 1, 1, headers.length)
      .setValues([headers]);

    if (values.length) {
      sheet.getRange(
        9, 1, values.length, headers.length
      ).setValues(values);
    }

    sheet.setFrozenRows(8);

  } else {
    sheet.getRange(
      1, 1, 1, headers.length
    ).setValues([headers]);

    if (values.length) {
      sheet.getRange(
        2, 1, values.length, headers.length
      ).setValues(values);
    }

    sheet.setFrozenRows(1);
  }

  const headerRow = isOverall ? 8 : 1;

  const dataStart = isOverall ? 9 : 2;

  if (values.length) {
    const dataRange = sheet.getRange(
      dataStart,
      isOverall ? 1 : 2,
      values.length,
      isOverall ? 10 : 10
    );

    // Accuracy and confidence interval percentages.
    sheet.getRange(
      dataStart, isOverall ? 4 : 5,
      values.length, 3
    ).setNumberFormat("0.00%");

    // Average odds.
    sheet.getRange(
      dataStart, isOverall ? 7 : 8,
      values.length, 1
    ).setNumberFormat("0.00");

    // Profit and stake.
    sheet.getRange(
      dataStart, isOverall ? 8 : 9,
      values.length, 2
    ).setNumberFormat("0.00");

    // ROI.
    sheet.getRange(
      dataStart, isOverall ? 10 : 11,
      values.length, 1
    ).setNumberFormat("0.00%");
  }

  sheet.getRange(
    headerRow, 1, 1, headers.length
  ).setFontWeight("bold");

  sheet.autoResizeColumns(
    1,
    headers.length
  );
}


/**
 * Normalize text.
 */
function normalizeStatisticsValue(value) {
  return String(value == null ? "" : value)
    .trim()
    .toUpperCase();
}


/**
 * Validate date.
 */
function isValidStatisticsDate(value) {
  if (value === "" || value == null) {
    return false;
  }

  const date = value instanceof Date
    ? value
    : new Date(value);

  return !isNaN(date.getTime());
}
