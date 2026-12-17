# Learn Machine Learning

An interactive machine learning course: 23 lessons in 9 worlds on a night-time level map, from features and labels to linear and logistic regression, train/test splits, overfitting and regularization, precision and recall, k-nearest neighbours, decision trees, random forests, k-means, PCA, cross-validation and pipelines.

- An **ML lab** runs in the page. Small from-scratch versions of scikit-learn's algorithms train live on seeded datasets: least squares and Ridge with polynomial features, logistic regression with a decision threshold, k-NN, a CART decision tree (Gini), a random forest (bootstrap samples, random features), and k-means with k-means++ starts.
- Every change to a setting retrains the model and redraws the plot: the fitted line with its residuals, the classifier's decision regions with train and held-out test points, or the clusters with their centres and an elbow chart.
- Metrics follow scikit-learn's definitions: MSE, RMSE, MAE, R², accuracy, precision, recall, F1, the confusion matrix, inertia and k-fold cross-validation scores.
- Each setup shows the **matching scikit-learn code** (train_test_split, make_pipeline, StandardScaler, PolynomialFeatures, cross_val_score and the estimator with its parameters).
- Quizzes and calculation exercises, plus XP, levels, streaks and badges; progress is saved in your browser.

Facts and quotes come from the scikit-learn 1.10 user guide and API reference (scikit-learn.org) and Google's Machine Learning Crash Course; every lesson links its sources. The lab is a teaching re-implementation, so its numbers can differ slightly from scikit-learn's, but the ideas and the code carry over.
