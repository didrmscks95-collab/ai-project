# Data Structure Specification

## 1. Purpose

This document defines the standard data structure used throughout the AI Sports Prediction Analytics project.

The purpose is to ensure consistent data collection, storage, validation, statistical analysis, and performance evaluation.

All scripts and analytical modules must follow the definitions established in this document.

## 2. Data Management Principles

The project follows these principles:

- Maintain a consistent data structure across all datasets.
- Preserve original prediction records.
- Separate prediction data from actual match results.
- Exclude pending and invalid records from settled performance calculations.
- Avoid duplicate match and prediction records.
- Maintain traceability for every prediction.
- Use standardized values for prediction types and settlement statuses.
- Ensure all statistical calculations are reproducible.

## 3. Prediction Data Structure

The prediction dataset stores individual predictions made before a sporting event.

### 3.1 Required Fields

| Field | Data Type | Description |
|---|---|---|
| prediction_id | String | Unique prediction identifier |
| match_id | String | Unique match identifier |
| prediction_date | DateTime | Date and time the prediction was recorded |
| match_date | DateTime | Scheduled match date and time |
| sport | String | Sport category |
| league | String | Competition or league name |
| home_team | String | Home team name |
| away_team | String | Away team name |
| prediction_type | String | Type of prediction |
| predicted_outcome | String | Selected outcome |
| odds | Decimal | Odds at the time of prediction |
| status | String | Prediction settlement status |

### 3.2 Optional Fields

| Field | Data Type | Description |
|---|---|---|
| source | String | Prediction source |
| confidence | Decimal | Model confidence score (0–1) |
| model_version | String | Prediction model version |
| notes | String | Additional information |
| created_at | DateTime | Record creation timestamp |
| updated_at | DateTime | Last modification timestamp |

## 4. Match Result Data Structure

Actual match results must be stored separately from prediction records.

| Field | Data Type | Description |
|---|---|---|
| match_id | String | Unique match identifier |
| match_date | DateTime | Match date and time |
| home_team | String | Home team |
| away_team | String | Away team |
| home_score | Integer | Home team score |
| away_score | Integer | Away team score |
| match_status | String | Match completion status |
| result | String | Final match result |
| updated_at | DateTime | Last result update |

### 4.1 Match Result Values

- HOME_WIN
- DRAW
- AWAY_WIN

These values apply to sports and competitions where draws are possible.

Sports without draws must use the applicable result definitions.

## 5. Prediction Categories

The following standardized prediction categories are supported.

| Category | Description |
|---|---|
| 1X2 | Home win, draw, or away win |
| MONEYLINE | Match winner |
| HANDICAP | Handicap-adjusted result |
| OVER_UNDER | Total score above or below a specified line |
| BOTH_TEAMS_SCORE | Whether both teams score |
| CORRECT_SCORE | Exact final score |

Additional prediction categories may be introduced when necessary.

Each category must have clearly defined settlement rules before being included in statistical calculations.

## 6. Settlement Status

Every prediction must have one of the following statuses.

| Status | Description | Included in Accuracy |
|---|---|---|
| PENDING | Awaiting match result | No |
| WON | Correct prediction | Yes |
| LOST | Incorrect prediction | Yes |
| VOID | Cancelled or invalid prediction | No |
| PUSH | Stake returned due to settlement rules | No |

Only WON and LOST predictions are included in the standard accuracy calculation.

## 7. Data Validation Rules

All prediction and match records must pass the following validation checks.

### 7.1 Identification

- prediction_id must be unique.
- match_id must reference a valid match record.
- Duplicate prediction records must be identified.

### 7.2 Date Validation

- prediction_date must not be later than match_date.
- Match dates must follow a consistent datetime format.
- Time zones must be standardized.

### 7.3 Odds Validation

- Odds must be numeric.
- Odds must be greater than 1.00.
- Missing or invalid odds must be flagged.

### 7.4 Prediction Validation

- prediction_type must belong to an approved category.
- predicted_outcome must match the selected prediction category.
- Every settled prediction must have a corresponding match result or settlement record.

### 7.5 Result Validation

- Final scores must be numeric and non-negative.
- A completed match must have a valid result.
- Predictions must not be settled against incomplete match results.

## 8. Statistical Calculation Rules

All performance metrics must use consistent calculation standards.

### 8.1 Accuracy

Accuracy is calculated as:

Accuracy = WON / (WON + LOST) × 100

Pending, Void, and Push records are excluded.

### 8.2 Total Predictions

Total Predictions = WON + LOST + PENDING + VOID + PUSH

### 8.3 Average Odds

Average Odds = Sum of Settled Prediction Odds / Number of Settled Predictions

Only valid odds from settled WON and LOST predictions are included.

### 8.4 ROI

For a standardized flat-stake model:

Profit = WON × (Odds - 1) - LOST

ROI = Profit / Total Settled Stake × 100

Push and Void predictions are excluded from total settled stake.

These calculations assume one unit of stake per prediction.

## 9. Combination Prediction Structure

Combination predictions must be stored separately from individual predictions.

### 9.1 Combination Fields

| Field | Data Type | Description |
|---|---|---|
| combination_id | String | Unique combination identifier |
| combination_date | DateTime | Combination creation date |
| prediction_id | String | Associated individual prediction |
| combination_odds | Decimal | Combined odds |
| combination_status | String | Overall settlement status |

A combination may contain multiple individual predictions.

### 9.2 Combination Rules

- Each combination must have a unique combination_id.
- Individual predictions must retain their original prediction_id.
- All component predictions must be settled before final combination settlement.
- A combination is considered WON only when all required selections are successful, subject to applicable settlement rules.
- Cancelled and void selections must follow the predefined combination settlement policy.

## 10. Data Integrity and Historical Records

Historical prediction records must be preserved.

The following rules apply:

- Original prediction records must not be overwritten without traceability.
- Corrections must be documented.
- Changes to match results must be recorded.
- Historical statistical reports must be reproducible.
- Data validation errors must be documented.
- All modifications should retain timestamps.

## 11. Future Extensions

The data structure may be extended to support:

- Additional sports and leagues.
- Historical odds tracking.
- Multiple prediction models.
- Probability calibration.
- Expected value analysis.
- Advanced combination analysis.
- Automated match result collection.
- Machine learning datasets.

Any structural changes must be documented and reviewed to maintain compatibility with existing analytical modules.

## 12. Version Control

**Document:** Data Structure Specification  
**Version:** 1.0.0  
**Status:** Initial Specification  
**Last Updated:** 2026-12-04

Changes to the data structure must be reflected in the corresponding scripts, validation rules, and analytical documentation.
