# Google Apps Script

## 1. Overview

This directory is intended to contain JavaScript-based automation scripts for Google Sheets.

The scripts will support historical sports prediction data management, statistical calculations, and automated reporting.

## 2. Planned Modules

### Historical Data Processing

- Import and organize historical match records.
- Standardize match and prediction data.
- Identify duplicate or incomplete records.

### Prediction Accuracy Analysis

- Calculate individual prediction accuracy.
- Aggregate results by league and competition.
- Evaluate prediction categories separately.

### Combination Analysis

- Analyze multi-match prediction records.
- Calculate successful and unsuccessful combinations.
- Compare individual and combination performance.

### Odds Analysis

- Organize recorded odds.
- Compare odds across historical records.
- Analyze prediction performance by odds range.

### Spreadsheet Optimization

- Reduce unnecessary spreadsheet operations.
- Use batch processing where appropriate.
- Optimize formulas and Apps Script execution.
- Improve processing efficiency for large datasets.

## 3. Development Environment

- Google Sheets
- Google Apps Script
- JavaScript

## 4. Implementation Guidelines

1. Preserve the existing spreadsheet structure whenever possible.
2. Avoid unnecessary changes to historical records.
3. Use clear and reusable functions.
4. Validate input data before processing.
5. Handle missing and invalid values safely.
6. Document important changes to calculation logic.

## 5. Testing and Validation

Before deploying scripts, verify:

- Accuracy calculations against manually checked samples.
- Correct handling of pending and cancelled matches.
- Duplicate record detection.
- Combination settlement logic.
- Processing performance with larger datasets.

Only verified functionality should be described as implemented.

## 6. Security

Do not commit:

- API keys
- Passwords
- Access tokens
- Private spreadsheet URLs
- Personal information
- Confidential third-party data

## 7. Current Implementation Status

The actual Apps Script source code has not yet been added to this repository.

Modules described above represent the intended development scope and should not be considered completed functionality.
