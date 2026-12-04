# Data Structure

## 1. Overview

This document defines a standardized data structure for managing sports match prediction records and historical results.

The structure is intended to support statistical analysis, performance evaluation, and automated data processing.

## 2. Match Information

| Field | Description |
|---|---|
| match_id | Unique match identifier |
| match_date | Scheduled match date |
| league | League or competition |
| home_team | Home team |
| away_team | Away team |
| home_score | Final home team score |
| away_score | Final away team score |
| match_status | Scheduled, finished, postponed, or cancelled |

## 3. Prediction Information

| Field | Description |
|---|---|
| prediction_id | Unique prediction identifier |
| match_id | Associated match identifier |
| prediction_type | Prediction category |
| predicted_outcome | Selected outcome |
| odds | Recorded odds, if available |
| prediction_date | Date the prediction was recorded |
| prediction_status | Pending, correct, incorrect, or void |

## 4. Combination Information

| Field | Description |
|---|---|
| combination_id | Unique combination identifier |
| prediction_id | Included prediction identifier |
| combination_type | Single or multiple selection |
| combination_odds | Combined odds, if available |
| combination_status | Pending, successful, unsuccessful, or void |

## 5. Statistical Metrics

The following indicators may be used for performance evaluation:

- Total predictions
- Settled predictions
- Correct predictions
- Incorrect predictions
- Prediction accuracy
- Average recorded odds
- League-specific accuracy
- Prediction category accuracy
- Combination success rate

## 6. Data Validation Rules

1. Each match must have a unique match identifier.
2. Each prediction must reference a valid match.
3. Match dates must follow a consistent date format.
4. Odds must be stored as numeric values when available.
5. Unsettled matches must not be included in settled prediction statistics.
6. Cancelled matches and void predictions must be handled separately.
7. Duplicate records should be identified before analysis.

## 7. Data Integrity

Historical records should be preserved to ensure reproducibility.

Changes to existing records should be documented where possible.

Personal information, confidential account credentials, and restricted third-party data must not be included in publicly distributed datasets.

## 8. Implementation Notes

The actual field names and data types may differ depending on the source spreadsheet.

The final implementation should be aligned with the existing Google Sheets structure and Apps Script logic.
