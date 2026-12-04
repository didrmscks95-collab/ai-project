
const ANALYSIS_ID = 'YOUR_ANALYSIS_SPREADSHEET_ID';
const SOURCE_ID = 'YOUR_SOURCE_SPREADSHEET_ID';

const LOG_TAB = '예측기록';

const HEAD = [
  'Recorded At',
  'Kickoff Time',
  'League',
  'Home Team',
  'Away Team',
  'Manual Prediction',
  'Odds Movement',
  'Base Probability',
  'Adjusted Probability',
  'Final Result',
  'Settlement Checked At',
  'Base Brier Score',
  'Adjusted Brier Score'
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Prediction Tracker')
    .addItem('Record and Settle Predictions', 'recordAndSettle')
    .addItem('Enable 15-Minute Auto Recording', 'enableAutoRecord')
    .addItem('Disable Auto Recording', 'disableAutoRecord')
    .addToUi();
}

function enableAutoRecord() {
  recordAndSettle();

  if (!ScriptApp.getProjectTriggers()
    .some(t => t.getHandlerFunction() === 'recordAndSettle')) {
    ScriptApp.newTrigger('recordAndSettle')
      .timeBased()
      .everyMinutes(15)
      .create();
  }
}

function disableAutoRecord() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'recordAndSettle')
    .forEach(t => ScriptApp.deleteTrigger(t));
}

function recordAndSettle() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(5000)) return;

  try {
    if (
      !ANALYSIS_ID ||
      ANALYSIS_ID === 'YOUR_ANALYSIS_SPREADSHEET_ID' ||
      !SOURCE_ID ||
      SOURCE_ID === 'YOUR_SOURCE_SPREADSHEET_ID'
    ) {
      throw new Error('Please configure your spreadsheet IDs.');
    }

    const book = SpreadsheetApp.openById(ANALYSIS_ID);
    const original = SpreadsheetApp.openById(SOURCE_ID);

    const source = original.getSheetByName('시트1');
    const dashboard = book.getSheetByName('간단분석');

    if (!source || !dashboard) {
      throw new Error(
        'The required source or dashboard sheet could not be found.'
      );
    }

    const log =
      book.getSheetByName(LOG_TAB) || book.insertSheet(LOG_TAB);

    if (!log.getLastRow()) {
      log.getRange(1, 1, 1, HEAD.length)
        .setValues([HEAD])
        .setFontWeight('bold');

      log.setFrozenRows(1);

      log.getRange('A2:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
      log.getRange('B2:B').setNumberFormat('@');
      log.getRange('K2:K').setNumberFormat('yyyy-mm-dd hh:mm:ss');
      log.getRange('H2:I').setNumberFormat('0.00%');
      log.getRange('L2:M').setNumberFormat('0.0000');

      log.getRange('O1:Q2').setValues([
        [
          'Settled Predictions',
          'Mean Brier Score (Base)',
          'Mean Brier Score (Adjusted)'
        ],
        [
          '=COUNT(L2:L)',
          '=IFERROR(AVERAGE(L2:L),"")',
          '=IFERROR(AVERAGE(M2:M),"")'
        ]
      ]);

      log.getRange('O1:Q1').setFontWeight('bold');
      log.getRange('P2:Q2').setNumberFormat('0.0000');
    }

    if (log.getRange('A1').getValue() !== HEAD[0]) {
      throw new Error(
        'Please check the existing Prediction Log sheet structure.'
      );
    }

    const end = Math.max(1, log.getLastRow());

    const previous = end > 1
      ? log.getRange(2, 1, end - 1, HEAD.length).getValues()
      : [];

    const now = new Date();
    const tz = original.getSpreadsheetTimeZone();

    const wall = Utilities.formatDate(
      now,
      tz,
      'yyyy-MM-dd HH:mm'
    );

    const captured = new Set(
      previous
        .filter(r => r[0])
        .map(r => fixtureKey_(r[1], r[2], r[3], r[4]))
    );

    let fresh = [];

    if (
      dashboard.getRange('O1').getDisplayValue() ===
      '배당 흐름 반영 추정치'
    ) {
      const length = Math.min(1000, dashboard.getLastRow()) - 1;

      if (length > 0) {
        const range = dashboard.getRange(2, 1, length, 15);

        const values = range.getValues();
        const display = range.getDisplayValues();

        fresh = values.flatMap((r, i) => {
          const d = display[i];

          const start = kickoff_(d[0], d[2], wall);
          const pick = clean_(d[8]);
          const flow = d.slice(9, 12).map(clean_);

          if (
            !start ||
            start <= wall ||
            !d[1] ||
            !d[3] ||
            !d[4] ||
            !pick ||
            !flow.every(x => /^[odx]$/.test(x)) ||
            ![r[13], r[14]].every(
              n => typeof n === 'number' && n >= 0 && n <= 1
            )
          ) {
            return [];
          }

          const key = fixtureKey_(start, d[1], d[3], d[4]);

          if (captured.has(key)) return [];

          captured.add(key);

          return [[
            now,
            start,
            d[1],
            d[3],
            d[4],
            d[8].trim(),
            flow.join(''),
            r[13],
            r[14],
            '',
            '',
            '',
            ''
          ]];
        });
      }
    }

    if (fresh.length) {
      const capacity = log.getMaxRows();

      if (end + fresh.length > capacity) {
        log.insertRowsAfter(
          capacity,
          Math.max(100, end + fresh.length - capacity)
        );
      }

      log.getRange(
        end + 1,
        1,
        fresh.length,
        HEAD.length
      ).setValues(fresh);
    }

    let settled = 0;

    if (previous.some(r => r[0] && !r[9] && r[1] < wall)) {
      const last = source.getLastRow();
      const first = Math.max(3, last - 2999);

      const evidence = new Map();

      if (last >= first) {
        for (
          const r of source
            .getRange(first, 1, last - first + 1, 16)
            .getDisplayValues()
        ) {
          if (!r[1] || !r[3] || !r[10] || !r[14]) continue;

          const start = kickoff_(r[0], r[2], wall);

          if (!start || start >= wall) continue;

          const key =
            fixtureKey_(start, r[1], r[3], r[10]) +
            '|' +
            clean_(r[14]);

          const code = clean_(r[15]);

          evidence.set(
            key,
            evidence.has(key)
              ? null
              : /^[odx]$/.test(code)
                ? code
                : null
          );
        }
      }

      const results = previous.map(r => {
        if (!r[0] || r[9] || r[1] >= wall) {
          return r.slice(9, 13);
        }

        const key =
          fixtureKey_(r[1], r[2], r[3], r[4]) +
          '|' +
          clean_(r[5]);

        const code = evidence.get(key);

        if (!code) return r.slice(9, 13);

        settled++;

        const hit = Number(code === 'o');

        return [
          code,
          now,
          (r[7] - hit) ** 2,
          (r[8] - hit) ** 2
        ];
      });

      if (settled) {
        log.getRange(2, 10, results.length, 4)
          .setValues(results);
      }
    }

    book.toast(
      'New predictions: ' +
      fresh.length +
      ' | Settled predictions: ' +
      settled
    );

  } finally {
    lock.releaseLock();
  }
}

function clean_(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function fixtureKey_(when, league, home, away) {
  return JSON.stringify([
    String(when),
    clean_(league),
    clean_(home),
    clean_(away)
  ]);
}

function kickoff_(dateText, timeText, wall) {
  const d = clean_(dateText).match(
    /^(\d{1,2})\.(\d{1,2})\s*([月火水木金土日])(?:\s*曜日)?(?:\s*@)?$/
  );

  const t = clean_(timeText).match(
    /^(\d{1,2}):(\d{2})(?::\d{2})?$/
  );

  if (!d || !t || +t[1] > 23 || +t[2] > 59) {
    return '';
  }

  const year = Number(wall.slice(0, 4));

  const today = Date.parse(
    wall.slice(0, 10) + 'T00:00:00Z'
  );

  const day = [year - 1, year, year + 1]
    .map(y => new Date(Date.UTC(y, +d[1] - 1, +d[2])))
    .filter(
      x =>
        x.getUTCMonth() === +d[1] - 1 &&
        x.getUTCDate() === +d[2]
    )
    .sort((a, b) => Math.abs(a - today) - Math.abs(b - today))[0];

  if (
    !day ||
    '日月火水木金土'[day.getUTCDay()] !== d[3]
  ) {
    return '';
  }

  return (
    day.toISOString().slice(0, 10) +
    ' ' +
    t[1].padStart(2, '0') +
    ':' +
    t[2]
  );
}
