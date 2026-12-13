---
title: Heart Disease Prediction
summary: 'Team project (three people) for the Jedha Data Essentials certificate: predicting heart disease from clinical data with scikit-learn.'
order: 4
period: '2026'
status: Coursework
tags: [Python, pandas, scikit-learn, Jupyter]
links:
  code: https://github.com/Flavioce1/Heart-Disease-Prediction
pipeline:
  - label: 918 records
  - label: cleaning
  - label: preprocessing
  - label: 3 models
  - label: evaluation
thumbAlt: 'Data flow of the project: 918 patient records are cleaned and preprocessed, three models are trained, then compared.'
---

918 patient records with 12 clinical features. We replaced physiologically impossible zero values,
built a preprocessing pipeline and compared logistic regression, a random forest and a decision tree
on an 80/20 stratified split. The random forest scored best (about 87% accuracy, 0.93 AUC-ROC);
logistic regression was close and easier to interpret.
