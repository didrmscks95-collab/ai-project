# Validation and Testing

## 1. Purpose

This document defines the validation criteria for the sports prediction analysis system.

The objective is to ensure that historical records, prediction probabilities, and settlement results are processed consistently.

## 2. Prediction Record Validation

Each prediction record should be checked for:

- Valid match date and kickoff time
- Consistent league and team names
- Valid prediction category
- Valid probability values
- Duplicate match records
- Correct settlement status

## 3. Probability Validation

Base and adjusted probabilities must be numeric values between 0 and 1.

The system should reject missing, invalid, or out-of-range probability values.

## 4. Settlement Validation

Settlement results should be compared against independently verified match results.

The supported result codes in the current implementation are:

| Code | Meaning |
|---|---|
| O | Home win |
| D | Draw |
| X | Away win |

Ambiguous or duplicate settlement evidence should not be treated as a confirmed result.

## 5. Brier Score

The current implementation uses the following calculation:

Brier Score = (Predicted Probability - Actual Outcome)^2

For a binary outcome:

- Correct outcome: 1
- Incorrect outcome: 0

Lower Brier Scores indicate better probabilistic accuracy.

Note: The current script evaluates the probability associated with the selected outcome. It does not calculate a complete multiclass Brier Score across all three possible outcomes.

## 6. Testing Scenarios

The following scenarios should be tested before production deployment:

1. New prediction records are captured correctly.
2. Duplicate matches are not recorded again.
3. Pending matches remain unsettled.
4. Valid historical results are matched correctly.
5. Ambiguous settlement evidence is excluded.
6. Invalid probability values are rejected.
7. Automatic recording runs at the configured interval.
8. Concurrent executions do not create duplicate records.

## 7. Performance Evaluation

Performance reports should distinguish between:

- Individual prediction accuracy
- Base probability performance
- Adjusted probability performance
- League-specific performance
- Combination performance

## 8. Verification Status

The validation criteria are documented, but comprehensive automated tests and independent verification results have not yet been published.

Only tested results should be reported as verified.
