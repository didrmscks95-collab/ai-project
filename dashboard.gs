
/**
 * AI Sports Prediction Analytics
 * Dashboard Generator
 *
 * Input:
 * Statistics_Overall
 * Statistics_Sport
 * Statistics_League
 * Statistics_Month
 *
 * Output:
 * Dashboard
 *
 * Version: 1.0.0
 */


/**
 * Main dashboard generator.
 */
function generateSportsDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const overallSheet = ss.getSheetByName("Statistics_Overall");
  const sportSheet = ss.getSheetByName("Statistics_Sport");
  const leagueSheet = ss.getSheetByName("Statistics_League");
  const monthSheet = ss.getSheetByName("Statistics_Month");

  if (!overallSheet) {
    throw new Error(
      "Statistics_Overall not found. Run statistics analysis first."
    );
  }

  const dashboard = getOrCreateDashboardSheet(ss);

  dashboard.clear();
  dashboard.getCharts().forEach(chart => {
    dashboard.removeChart(chart);
  });

  const overall = readOverallStatistics(overallSheet);

  const sportData = readGroupedStatistics(sportSheet);
  const leagueData = readGroupedStatistics(leagueSheet);
  const monthData = readGroupedStatistics(monthSheet);

  buildDashboardHeader(dashboard);

  buildKpiSection(dashboard, overall);

  buildSportChart(dashboard, sportData);

  buildLeagueChart(dashboard, leagueData);

  buildMonthlyChart(dashboard, monthData);

  buildResultDistribution(dashboard, overall);

  dashboard.setColumnWidths(1, 12, 110);
  dashboard.setColumnWidth(1, 150);
  dashboard.setColumnWidth(2, 130);

  dashboard.setFrozenRows(2);

  ss.setActiveSheet(dashboard);

  ss.toast(
    "Dashboard generated successfully.",
    "Sports Analytics",
    8
  );
}


/**
 * Get or create Dashboard sheet.
 */
function getOrCreateDashboardSheet(ss) {
  let sheet = ss.getSheetByName("Dashboard");

  if (!sheet) {
    sheet = ss.insertSheet("Dashboard");
  }

  return sheet;
}


/**
 * Dashboard title.
 */
function buildDashboardHeader(sheet) {
  sheet.getRange("A1:L1")
    .merge()
    .setValue("AI SPORTS PREDICTION ANALYTICS");

  sheet.getRange("A1")
    .setFontSize(18)
    .setFontWeight("bold")
    .setHorizontalAlignment("center");

  sheet.getRange("A2:L2")
    .merge()
    .setValue(
      "Statistical Performance Dashboard"
    );

  sheet.getRange("A2")
    .setHorizontalAlignment("center")
    .setFontStyle("italic");
}


/**
 * Read overall statistics.
 *
 * Expected structure:
 * A1:B6 = summary
 * A8:J8 = metric headers
 * A9:J9 = metric values
 */
function readOverallStatistics(sheet) {
  const summaryValues = sheet.getRange("A1:B6").getValues();

  const summary = {};

  summaryValues.slice(1).forEach(row => {
    summary[String(row[0])] = row[1];
  });

  const metrics = sheet.getRange("A9:J9").getValues()[0];

  return {
    totalPredictions: summary["Total Predictions"] || 0,
    settledPredictions: summary["Settled Predictions"] || 0,
    pendingPredictions: summary["Pending Predictions"] || 0,
    voidPredictions: summary["Void Predictions"] || 0,
    pushPredictions: summary["Push Predictions"] || 0,

    accuracy: Number(metrics[3]) || 0,
    averageOdds: Number(metrics[6]) || 0,
    profit: Number(metrics[7]) || 0,
    roi: Number(metrics[9]) || 0,
    wins: Number(metrics[1]) || 0,
    losses: Number(metrics[2]) || 0
  };
}


/**
 * Read grouped statistics.
 *
 * Expected columns:
 * A = category
 * B = total
 * C = wins
 * D = losses
 * E = accuracy
 * F = confidence lower
 * G = confidence upper
 * H = average odds
 * I = profit
 * J = total stake
 * K = ROI
 */
function readGroupedStatistics(sheet) {
  if (!sheet || sheet.getLastRow() < 2) {
    return [];
  }

  const values = sheet.getRange(
    2,
    1,
    sheet.getLastRow() - 1,
    11
  ).getValues();

  return values
    .filter(row => row[0] !== "")
    .map(row => ({
      category: String(row[0]),
      total: Number(row[1]) || 0,
      wins: Number(row[2]) || 0,
      losses: Number(row[3]) || 0,
      accuracy: Number(row[4]) || 0,
      averageOdds: Number(row[7]) || 0,
      profit: Number(row[8]) || 0,
      roi: Number(row[10]) || 0
    }));
}


/**
 * KPI section.
 */
function buildKpiSection(sheet, data) {
  const kpis = [
    ["Total Predictions", data.totalPredictions],
    ["Settled Predictions", data.settledPredictions],
    ["Accuracy", data.accuracy],
    ["ROI", data.roi],
    ["Average Odds", data.averageOdds],
    ["Total Profit", data.profit]
  ];

  sheet.getRange(4, 1, kpis.length, 2)
    .setValues(kpis);

  sheet.getRange("A4:A9")
    .setFontWeight("bold");

  sheet.getRange("B6:B7")
    .setNumberFormat("0.00%");

  sheet.getRange("B8")
    .setNumberFormat("0.00");

  sheet.getRange("B9")
    .setNumberFormat("0.00");

  sheet.getRange("A4:B9")
    .setBorder(
      true, true, true, true, true, true
    );
}


/**
 * Sport accuracy chart.
 */
function buildSportChart(sheet, data) {
  if (!data.length) return;

  const rows = [
    ["Sport", "Accuracy"]
  ];

  data.forEach(item => {
    rows.push([
      item.category,
      item.accuracy
    ]);
  });

  writeChartSource(sheet, 1, 14, rows);

  const chart = sheet.newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(
      sheet.getRange(
        1, 14, rows.length, 2
      )
    )
    .setPosition(11, 1, 0, 0)
    .setOption("title", "Accuracy by Sport")
    .setOption("legend", { position: "none" })
    .setOption("hAxis", {
      format: "percent",
      minValue: 0
    })
    .setOption("width", 550)
    .setOption("height", 300)
    .build();

  sheet.insertChart(chart);
}


/**
 * League accuracy chart.
 */
function buildLeagueChart(sheet, data) {
  if (!data.length) return;

  const sorted = data
    .slice()
    .sort((a, b) => b.accuracy - a.accuracy)
    .slice(0, 10);

  const rows = [
    ["League", "Accuracy"]
  ];

  sorted.forEach(item => {
    rows.push([
      item.category,
      item.accuracy
    ]);
  });

  writeChartSource(sheet, 1, 17, rows);

  const chart = sheet.newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(
      sheet.getRange(
        1, 17, rows.length, 2
      )
    )
    .setPosition(11, 7, 0, 0)
    .setOption("title", "Top 10 Leagues by Accuracy")
    .setOption("legend", { position: "none" })
    .setOption("hAxis", {
      format: "percent",
      minValue: 0
    })
    .setOption("width", 550)
    .setOption("height", 300)
    .build();

  sheet.insertChart(chart);
}


/**
 * Monthly accuracy trend.
 */
function buildMonthlyChart(sheet, data) {
  if (!data.length) return;

  const sorted = data
    .slice()
    .sort((a, b) =>
      a.category.localeCompare(b.category)
    );

  const rows = [
    ["Month", "Accuracy"]
  ];

  sorted.forEach(item => {
    rows.push([
      item.category,
      item.accuracy
    ]);
  });

  writeChartSource(sheet, 1, 20, rows);

  const chart = sheet.newChart()
    .setChartType(Charts.ChartType.LINE)
    .addRange(
      sheet.getRange(
        1, 20, rows.length, 2
      )
    )
    .setPosition(28, 1, 0, 0)
    .setOption("title", "Monthly Accuracy Trend")
    .setOption("legend", { position: "none" })
    .setOption("vAxis", {
      format: "percent",
      minValue: 0
    })
    .setOption("width", 750)
    .setOption("height", 300)
    .build();

  sheet.insertChart(chart);
}


/**
 * Win/Loss distribution chart.
 */
function buildResultDistribution(sheet, data) {
  const rows = [
    ["Result", "Count"],
    ["WON", data.wins],
    ["LOST", data.losses]
  ];

  writeChartSource(sheet, 1, 23, rows);

  const chart = sheet.newChart()
    .setChartType(Charts.ChartType.PIE)
    .addRange(
      sheet.getRange("W1:X3")
    )
    .setPosition(28, 7, 0, 0)
    .setOption("title", "Win / Loss Distribution")
    .setOption("pieHole", 0.35)
    .setOption("width", 550)
    .setOption("height", 300)
    .build();

  sheet.insertChart(chart);
}


/**
 * Write chart source data.
 */
function writeChartSource(sheet, startRow, startColumn, values) {
  sheet.getRange(
    startRow,
    startColumn,
    values.length,
    values[0].length
  ).setValues(values);
}
