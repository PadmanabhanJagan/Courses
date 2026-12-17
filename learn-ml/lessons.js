/* Learn Machine Learning: lessons. Facts follow the scikit-learn user guide and API reference (scikit-learn 1.10) and
   Google's Machine Learning Crash Course; each lesson links its sources. */
(function (root) {
  const SK = (t, path) => [`${t} · scikit-learn docs`, `https://scikit-learn.org/stable/${path}`];
  const SRC = {
    linear: SK('Linear models (least squares, Ridge, logistic regression)', 'modules/linear_model.html'), logreg: SK('LogisticRegression API', 'modules/generated/sklearn.linear_model.LogisticRegression.html'),
    knn: SK('Nearest neighbors', 'modules/neighbors.html'), knnapi: SK('KNeighborsClassifier API', 'modules/generated/sklearn.neighbors.KNeighborsClassifier.html'), tree: SK('Decision trees', 'modules/tree.html'), ens: SK('Ensembles: random forests', 'modules/ensemble.html'),
    clus: SK('Clustering: k-means', 'modules/clustering.html'), kmapi: SK('KMeans API', 'modules/generated/sklearn.cluster.KMeans.html'), pca: SK('Decomposition (PCA)', 'modules/decomposition.html'),
    metrics: SK('Metrics and scoring', 'modules/model_evaluation.html'), r2: SK('r2_score API', 'modules/generated/sklearn.metrics.r2_score.html'), cv: SK('Cross-validation', 'modules/cross_validation.html'), cvs: SK('cross_val_score API', 'modules/generated/sklearn.model_selection.cross_val_score.html'),
    prep: SK('Preprocessing data (StandardScaler)', 'modules/preprocessing.html'), pipe: SK('Pipelines and composite estimators', 'modules/compose.html'), pit: SK('Common pitfalls (data leakage)', 'common_pitfalls.html'), split: SK('train_test_split API', 'modules/generated/sklearn.model_selection.train_test_split.html'),
    mlcc: ['Machine Learning Crash Course · Google for Developers', 'https://developers.google.com/machine-learning/crash-course']
  };
  const CHAPTERS = ['What ML is', 'Linear regression', 'Training & testing', 'Overfitting', 'Classification', 'Evaluating classifiers', 'More models', 'Unsupervised learning', 'Real-world workflow'];
  const C = (t, b, x = {}) => ({ k: 'concept', t, b, ...x });
  const T = (t, b, goal, hint, sol, chk, cfg, ctl, x = {}) => ({ k: 'try', t, b, goal, hint, sol, chk, cfg, ctl, ...x });
  const Q = (t, b, q, opts, ans, why, x = {}) => ({ k: 'try', t, b, goal: 'Answer the question below.', hint: x.hint || 'Read the explanation above again.', tool: { q, opts, ans, why }, ...x });
  const K = (t, b, fields, x = {}) => ({ k: 'try', t, b, goal: 'Work out the answers and press Check.', hint: x.hint || 'Use the formulas above.', calc: fields, ...x });
  const L = (c, t, src, steps) => ({ c, t, src: src.map(k => SRC[k]), steps });
  const p = s => `<p>${s}</p>`;
  const cd = s => `<code>${s}</code>`;
  /* controls: [path, label, kind, min, max, step] */
  const W = ['params.w', 'slope w', 'range', 0, 2, 0.01], B = ['params.b', 'intercept b', 'range', -50, 150, 1];
  const DEG = ['params.degree', 'polynomial degree', 'range', 1, 12, 1], ALPHA = ['params.alpha', 'alpha (Ridge)', 'log', 0, 1], TH = ['params.threshold', 'decision threshold', 'range', 0.05, 0.95, 0.05];
  const KK = ['params.k', 'n_neighbors', 'range', 1, 31, 1], MD = ['params.max_depth', 'max_depth', 'range', 1, 12, 1], NE = ['params.n_estimators', 'n_estimators', 'range', 1, 100, 1], NC = ['params.n_clusters', 'n_clusters', 'range', 1, 8, 1];
  const TEST = ['test', 'test_size', 'range', 0.1, 0.5, 0.05], SCALE = ['scale', 'StandardScaler', 'check'], CV = ['cv', 'cv folds', 'range', 2, 10, 1];
  const MODEL = ['model', 'model', 'select', [['logreg', 'LogisticRegression'], ['knn', 'KNeighborsClassifier'], ['tree', 'DecisionTreeClassifier'], ['forest', 'RandomForestClassifier']]];
  const HOUSES = { data: 'houses', model: 'linreg', params: {} };
  const CURVE = d => ({ data: 'curve', model: 'linreg', params: { degree: d, alpha: 0 }, test: 0.4, seed: 2 });
  const CUST = { data: 'customers', model: 'knn', params: { k: 5 }, scale: true };
  const FRAUD = t => ({ data: 'fraud', model: 'logreg', params: { threshold: t }, test: 0.4 });

  const LESSONS = [
    /* ---------- 1. What ML is ---------- */
    L(0, 'Learning from examples', ['mlcc', 'linear'], [
      C('Rules vs learning', p('In ordinary programming you write the rules: "if the amount is over $500 and it\'s 3 a.m., flag it". In <b>machine learning</b> you give the computer many <b>examples</b> with the right answers, and an algorithm finds the rule itself. The result is called a <b>model</b>, and you use it to make <b>predictions</b> on new data.') + p('The canvas shows a model that learned house prices from 50 examples. This course runs small versions of scikit-learn\'s algorithms in your browser and shows the matching Python code for each one.'), { cfg: HOUSES }),
      C('Three kinds of learning', '<p>• <b>Supervised learning</b>: examples come with answers (labels). Predicting a number is <b>regression</b>; predicting a category is <b>classification</b>.<br>• <b>Unsupervised learning</b>: no labels; find structure, such as groups (<b>clustering</b>).<br>• <b>Reinforcement learning</b>: an agent learns by trial and error from rewards.</p>'),
      Q('Check', '', 'Predicting tomorrow\'s temperature in °C from past weather is…', ['Classification', 'Regression', 'Clustering', 'Reinforcement learning'], 1, 'The answer is a number, so it is regression.'),
      Q('Check', '', 'Grouping customers by behaviour when you have no labels is…', ['Regression', 'Classification', 'Clustering (unsupervised)', 'Reinforcement learning'], 2, 'No labels and finding groups: clustering.')
    ]),
    L(0, 'Features and labels', ['mlcc', 'split'], [
      C('X and y', p('Each example is a row. Its inputs are <b>features</b> (scikit-learn calls the table of features ' + cd('X') + ') and the answer to predict is the <b>label</b> or target (' + cd('y') + '). For house prices, a feature could be the size and the label is the price.') + p('Every scikit-learn model has the same two main methods: ' + cd('model.fit(X, y)') + ' learns from examples and ' + cd('model.predict(X_new)') + ' makes predictions.'), { cfg: HOUSES }),
      Q('Check', p('A bank predicts whether a loan will be repaid from the applicant\'s income, age and debts.'), 'What is the label?', ['Income', 'Age', 'Whether the loan is repaid', 'Debts'], 2, 'That is what we want to predict; the others are features.'),
      Q('Check', '', 'Which method trains a scikit-learn model?', ['model.predict()', 'model.fit()', 'model.score()', 'model.train()'], 1, 'fit(X, y) learns from the training examples.')
    ]),

    /* ---------- 2. Linear regression ---------- */
    L(1, 'Fit a line by hand', ['linear', 'metrics'], [
      C('A straight-line model', p('<b>Linear regression</b> predicts with a straight line: ' + cd('price = w × size + b') + '. ' + cd('w') + ' (the slope or <b>coefficient</b>) says how much the price rises per m²; ' + cd('b') + ' (the <b>intercept</b>) is where the line starts.') + p('The red bars on the plot are the <b>errors</b> (residuals): the gap between each real price and the line.')),
      T('Beat the guess', p('Move the sliders to fit the line yourself. The goal is a small <b>mean squared error</b> (MSE): the average of the squared errors.'), 'Get the MSE on all 50 houses to 320 or less.', 'Try a slope near 1.2 and an intercept near 35.', { 'params.w': 1.17, 'params.b': 35 }, r => r.train.mse > 320 ? `MSE is ${r.train.mse.toFixed(1)}. Keep adjusting.` : null, { data: 'houses', model: 'manual', params: { w: 0.5, b: 100 }, noSplit: true }, [W, B])
    ]),
    L(1, 'Least squares', ['linear'], [
      C('Let the algorithm fit it', p('Instead of guessing, ' + cd('LinearRegression') + ' finds the w and b with the <b>smallest possible</b> sum of squared errors ("ordinary least squares"). On these 50 houses it gives about w = 1.17 and b = 35.1: no hand-tuning beats it on this data.'), { cfg: { data: 'houses', model: 'linreg', params: {}, noSplit: true } }),
      K('Use the model', p('A model learned ' + cd('price = 1.17 × size + 35.1') + ' (price in thousands of dollars).'), [{ label: 'predicted price for 100 m² (k$)', ans: 152.1, tol: 0.2 }, { label: 'predicted price for 150 m² (k$)', ans: 210.6, tol: 0.2 }], { hint: '1.17 × 100 + 35.1' })
    ]),
    L(1, 'Measuring regression error', ['metrics', 'r2'], [
      C('MSE, RMSE, MAE and R²', '<p>• <b>MSE</b>: mean of the squared errors. Big errors count a lot.<br>• <b>RMSE</b>: the square root of MSE, back in the label\'s units.<br>• <b>MAE</b>: mean of the absolute errors.<br>• <b>R²</b>: how much of the variation the model explains. scikit-learn: the "best possible score is 1.0 and it can be negative (because the model can be arbitrarily worse)".</p>', { cfg: HOUSES }),
      K('Compute them', p('A model\'s errors on three houses are <b>2</b>, <b>−1</b> and <b>3</b>.'), [{ label: 'MSE', ans: 4.667, tol: 0.01 }, { label: 'RMSE', ans: 2.160, tol: 0.01 }, { label: 'MAE', ans: 2, tol: 0.01 }], { hint: 'MSE = (4 + 1 + 9) / 3. RMSE = √MSE. MAE = (2 + 1 + 3) / 3.' }),
      Q('Check', '', 'What does an R² of 0 mean?', ['Perfect predictions', 'No better than always predicting the average', 'Every prediction is 0', 'It is impossible'], 1, 'R² compares the model with simply predicting the mean; 0 means no improvement.')
    ]),

    /* ---------- 3. Training & testing ---------- */
    L(2, 'Why hold out test data', ['cv', 'split'], [
      C('The memorising trap', p('A model is useful only if it works on data it has <b>never seen</b>. scikit-learn\'s guide: "a model that would just repeat the labels of the samples that it has just seen would have a perfect score but would fail to predict anything useful on yet-unseen data."') + p('So we split the data: train on one part and measure on the held-out <b>test set</b>. On the canvas, hollow points are test data the model never saw.'), { cfg: HOUSES }),
      Q('Check', '', 'Where should you measure a model\'s real-world performance?', ['On the training data', 'On held-out test data', 'On the training and test data together', 'Measuring is not needed'], 1, 'Only unseen data tells you how it will do on new cases.')
    ]),
    L(2, 'train_test_split', ['split'], [
      C('Splitting in scikit-learn', p(cd('train_test_split(X, y, test_size=0.25, random_state=0)') + ' shuffles the rows and splits them. If you set neither size, the docs say test_size "will be set to 0.25". ' + cd('random_state') + ' fixes the shuffle so the split is repeatable.')),
      T('Change the split', '', 'Set test_size to 0.3 so 15 of the 50 houses are held out.', 'Move the test_size slider to 0.30.', { test: 0.3 }, r => r.Xte.length !== 15 ? `${r.Xte.length} houses are in the test set.` : null, { data: 'houses', model: 'linreg', params: {}, test: 0.25 }, [TEST]),
      Q('Check', '', 'What is the default test_size when you set neither test_size nor train_size?', ['0.1', '0.2', '0.25', '0.5'], 2, 'The documented default is 0.25.')
    ]),
    L(2, 'Data leakage', ['pit', 'pipe'], [
      C('Peeking at the answers', p('scikit-learn: "Data leakage occurs when information that would not be available at prediction time is used when building the model." It makes test scores look better than real life. A classic mistake is fitting a scaler (or any preprocessing) on <b>all</b> the data before splitting: the test set\'s statistics leak into training.') + p('The fix: split first, and fit preprocessing on the training data only. A <b>Pipeline</b> does that for you.'), { cfg: CUST }),
      Q('Check', '', 'Which of these leaks information?', ['Fitting StandardScaler on the training set only', 'Fitting StandardScaler on all data, then splitting', 'Using a Pipeline with cross-validation', 'Setting random_state'], 1, 'The scaler saw the test data, so the test set is no longer unseen.')
    ]),

    /* ---------- 4. Overfitting ---------- */
    L(3, 'Underfitting and overfitting', ['linear', 'mlcc'], [
      C('Too simple, too complex', p('A model that is too simple <b>underfits</b>: it misses the pattern, so both training and test errors are high. A model that is too flexible <b>overfits</b>: it learns the noise in the training data, so training error is tiny but test error is large.') + p('Here the data follows a wave. A polynomial of degree d can bend d−1 times.'), { cfg: CURVE(1) }),
      T('Find the sweet spot', p('Move the degree and watch the train and test MSE.'), 'Pick the degree that gives a test MSE of 0.08 or less.', 'Low degrees underfit and high degrees overfit; try degree 4.', { 'params.degree': 4 }, r => r.test.mse > 0.08 ? `Test MSE is ${r.test.mse.toFixed(3)}.` : null, CURVE(1), [DEG]),
      Q('Check', p('At degree 12, training MSE is the lowest of all, but test MSE is about 1.5.'), 'What is happening?', ['Underfitting', 'Overfitting', 'Data leakage', 'A perfect model'], 1, 'Tiny training error with a large test error is the sign of overfitting.')
    ]),
    L(3, 'Regularization', ['linear'], [
      C('Penalising big weights', p('<b>Regularization</b> keeps a flexible model from going wild by penalising large coefficients. <b>Ridge</b> regression adds a penalty with strength ' + cd('alpha') + ': the docs say "the larger the value of α, the greater the amount of shrinkage" of the coefficients toward zero.')),
      T('Tame degree 12', p('The degree is fixed at 12 and overfits badly.'), 'Choose an alpha that brings test MSE down to 0.085 or less.', 'Try a small alpha such as 0.0001 to 0.001.', { 'params.alpha': 0.0001 }, r => r.test.mse > 0.085 ? `Test MSE is ${r.test.mse.toFixed(3)}.` : null, CURVE(12), [ALPHA]),
      Q('Check', '', 'What happens if alpha is far too large?', ['The model overfits more', 'The coefficients shrink so much that the model underfits', 'Nothing', 'Training fails'], 1, 'Too much shrinkage flattens the model, so it underfits (try alpha = 1).')
    ]),

    /* ---------- 5. Classification ---------- */
    L(4, 'Logistic regression', ['linear', 'logreg'], [
      C('From scores to probabilities', p('<b>Logistic regression</b> is a classifier, despite its name. It computes a weighted score like linear regression, then squashes it into a probability between 0 and 1 with the <b>sigmoid</b> function: ' + cd('σ(z) = 1 / (1 + e^(−z))') + '. If the probability is at least 0.5, it predicts class 1.') + p('The canvas shows students: hours studied and slept, and whether they passed. The shading is the model\'s probability of passing; the line between the colours is the <b>decision boundary</b>.'), { cfg: { data: 'students', model: 'logreg', params: {} } }),
      K('The sigmoid', p('Use ' + cd('σ(z) = 1 / (1 + e^(−z))') + '. e² ≈ 7.389.'), [{ label: 'σ(0)', ans: 0.5, tol: 0.005 }, { label: 'σ(2)', ans: 0.881, tol: 0.005 }, { label: 'σ(−2)', ans: 0.119, tol: 0.005 }], { hint: 'σ(2) = 1 / (1 + e^(−2)) = 1 / (1 + 0.1353)' }),
      Q('Check', '', 'In scikit-learn 1.10, which parameter sets LogisticRegression\'s regularization strength?', ['C, the recommended way', 'alpha (C is deprecated; alpha = 1/C)', 'max_depth', 'n_neighbors'], 1, 'Version 1.10 deprecated C in favour of alpha, where alpha is equivalent to 1/C.')
    ]),
    L(4, 'Probabilities and thresholds', ['logreg', 'metrics'], [
      C('Moving the threshold', p('The 0.5 cut-off is only a default. With scikit-learn you can use ' + cd('model.predict_proba(X)[:, 1]') + ' and choose your own threshold. A lower threshold flags more cases as positive: you catch more real positives, but also raise more false alarms.') + p('The data: 200 card payments, 10 of them fraud (5%).'), { cfg: FRAUD(0.5) }),
      T('Catch every fraud', p('At 0.5 the model catches only 2 of the 5 frauds in the test set.'), 'Set the threshold so recall is 100% (all 5 frauds caught) and precision is at least 80%.', 'Lower the threshold step by step and watch precision and recall.', { 'params.threshold': 0.25 }, r => r.test.recall < 1 ? `Recall is ${(r.test.recall * 100).toFixed(0)}%.` : r.test.precision < 0.8 ? `Precision is ${(r.test.precision * 100).toFixed(0)}%: too many false alarms.` : null, FRAUD(0.5), [TH])
    ]),

    /* ---------- 6. Evaluating classifiers ---------- */
    L(5, 'The confusion matrix', ['metrics'], [
      C('Four outcomes', p('For a yes/no classifier every prediction is one of: <b>true positive</b> (TP), <b>false positive</b> (FP), <b>true negative</b> (TN) or <b>false negative</b> (FN).') + '<p>• <b>accuracy</b> = (TP + TN) / all<br>• <b>precision</b> = TP / (TP + FP): of those flagged, how many were right<br>• <b>recall</b> = TP / (TP + FN): of the real positives, how many were found<br>• <b>F1</b> = 2 × precision × recall / (precision + recall)</p>' + p('scikit-learn: "precision is the ability of the classifier not to label as positive a sample that is negative, and recall is the ability of the classifier to find all the positive samples."'), { cfg: FRAUD(0.5) }),
      K('Work it out', p('A test gives TP = 40, FP = 10, FN = 20, TN = 130.'), [{ label: 'accuracy', ans: 0.85, tol: 0.005 }, { label: 'precision', ans: 0.8, tol: 0.005 }, { label: 'recall', ans: 0.667, tol: 0.005 }, { label: 'F1', ans: 0.727, tol: 0.005 }], { hint: 'accuracy = 170/200, precision = 40/50, recall = 40/60.' })
    ]),
    L(5, 'The accuracy trap', ['metrics'], [
      C('When accuracy lies', p('In the fraud test set, 75 of 80 payments are normal. A useless "model" that says <b>never fraud</b> scores 75/80 = <b>93.75% accuracy</b>, and catches no fraud at all. With imbalanced classes, look at precision, recall and F1 (scikit-learn\'s ' + cd('classification_report') + ' prints them all).'), { cfg: FRAUD(0.95) }),
      Q('Check', '', 'For a cancer screening test, which mistake is usually worse?', ['A false positive (an extra check)', 'A false negative (a missed cancer)', 'Both are equally bad', 'Neither matters'], 1, 'Missing a real case is costly, so screening favours high recall.'),
      Q('Check', '', 'For a spam filter, which metric protects you from losing real emails?', ['Recall of the spam class', 'Precision of the spam class', 'Training accuracy', 'R²'], 1, 'High precision means few real emails get wrongly sent to spam.')
    ]),

    /* ---------- 7. More models ---------- */
    L(6, 'k-nearest neighbours', ['knn', 'knnapi'], [
      C('Vote of the neighbours', p('<b>k-nearest neighbours</b> (k-NN) stores the training data. To classify a new point, it finds the k closest training points and takes a majority vote. ' + cd('KNeighborsClassifier') + '\'s default is ' + cd('n_neighbors=5') + '. A small k follows every noisy point (overfitting); a large k smooths too much.'), { cfg: { data: 'moons', model: 'knn', params: { k: 1 } } }),
      T('Choose k', p('The two classes curve around each other, so a straight line can\'t separate them.'), 'Find a k that gives test accuracy of at least 97.5%.', 'Try odd values between 3 and 11.', { 'params.k': 5 }, r => r.test.acc < 0.975 ? `Test accuracy is ${(r.test.acc * 100).toFixed(1)}%.` : null, { data: 'moons', model: 'knn', params: { k: 1 } }, [KK])
    ]),
    L(6, 'Feature scaling', ['prep', 'knn'], [
      C('Different units', p('k-NN measures distances. If one feature is income in dollars (20,000–120,000) and another is age in years (18–70), income dominates every distance and age is almost ignored. ' + cd('StandardScaler') + ' rescales each feature to "zero mean and unit variance", so they count equally.')),
      T('Scale the features', '', 'Turn on StandardScaler and get test accuracy above 95%.', 'Tick StandardScaler.', { scale: true }, r => r.test.acc <= 0.95 ? `Test accuracy is ${(r.test.acc * 100).toFixed(1)}%.` : null, { data: 'customers', model: 'knn', params: { k: 5 }, scale: false }, [SCALE])
    ]),
    L(6, 'Decision trees', ['tree'], [
      C('Yes/no questions', p('A <b>decision tree</b> asks a series of yes/no questions about the features ("is x₁ ≤ 0.4?") and predicts at the leaves. scikit-learn chooses each split to reduce <b>Gini impurity</b> (the default criterion). The docs: "Use max_depth to control the size of the tree to prevent overfitting." With no limit, a tree keeps splitting until it fits the training data perfectly.'), { cfg: { data: 'moons', model: 'tree', params: { max_depth: 99 } } }),
      T('A small tree', p('The unlimited tree is 100% right on training data but only 92.5% on test data.'), 'Find a max_depth of 3 or less that still reaches 90% test accuracy.', 'Try depths 1, 2 and 3.', { 'params.max_depth': 3 }, (r, c) => +c.params.max_depth > 3 ? 'Use a max_depth of 3 or less.' : r.test.acc < 0.9 ? `Test accuracy is ${(r.test.acc * 100).toFixed(1)}%.` : null, { data: 'moons', model: 'tree', params: { max_depth: 12 } }, [MD])
    ]),
    L(6, 'Random forests', ['ens'], [
      C('Many trees vote', p('A <b>random forest</b> trains many trees and lets them vote. From the docs: "each tree in the ensemble is built from a sample drawn with replacement (i.e., a bootstrap sample) from the training set", and at each split "a random subset of the features is considered". The trees make different mistakes, so the vote is steadier than any single tree. Move n_estimators to see the boundary smooth out.'), { cfg: { data: 'moons', model: 'forest', params: { n_estimators: 1 } }, ctl: [NE] }),
      Q('Check', '', 'Why does a random forest train each tree on a bootstrap sample?', ['To make every tree identical', 'So the trees differ and their errors partly cancel out in the vote', 'To use less memory', 'Because trees cannot use all the data'], 1, 'Diversity among the trees is what makes the vote better than one tree.')
    ]),

    /* ---------- 8. Unsupervised learning ---------- */
    L(7, 'k-means clustering', ['clus', 'kmapi'], [
      C('Finding groups', p('<b>k-means</b> splits unlabelled data into k clusters. It places k centres, assigns each point to its nearest centre, moves each centre to the mean of its points, and repeats. scikit-learn: it "aims to choose centroids that minimise the inertia, or within-cluster sum-of-squares". Its default start is <b>k-means++</b>, which spreads the first centres out.')),
      T('How many groups?', p('The chart below the plot shows the inertia for every k. Inertia always falls as k grows, so look for the <b>elbow</b>, where adding clusters stops helping much.'), 'Set n_clusters to the elbow of the inertia curve.', 'The big drop stops after k = 3.', { 'params.n_clusters': 3 }, (r, c) => +c.params.n_clusters !== 3 ? 'That isn\'t the elbow yet: look where the curve flattens.' : null, { data: 'clusters', model: 'kmeans', params: { n_clusters: 1 } }, [NC])
    ]),
    L(7, 'Dimensionality reduction', ['pca'], [
      C('PCA', p('Real data often has dozens or thousands of features. <b>Principal component analysis</b> (PCA) finds new axes, the <b>principal components</b>, along which the data varies most, and keeps only the first few. That compresses the data, speeds up other models and lets you plot high-dimensional data in 2D.') + p('In scikit-learn: ' + cd('PCA(n_components=2).fit_transform(X)') + '.') + p('The canvas runs PCA on two strongly related features of the houses (size and price, both standardised): the first component lies along the diagonal and carries almost all the variance.'), { view: 'pca' }),
      Q('Check', '', 'What does the first principal component capture?', ['The direction of greatest variance in the data', 'The label', 'The mean of each feature', 'A random direction'], 0, 'Each component is the direction of greatest remaining variance.')
    ]),

    /* ---------- 9. Real-world workflow ---------- */
    L(8, 'Cross-validation', ['cv', 'cvs'], [
      C('More than one split', p('One test split can be lucky or unlucky. In <b>k-fold cross-validation</b> "the training set is split into k smaller sets"; the model is trained on k−1 folds and scored on the remaining one, k times. ' + cd('cross_val_score(model, X, y, cv=5)') + ' returns the k scores (5-fold is the default when cv is None).')),
      T('Choose k by cross-validation', p('Each bar under the plot is one fold\'s accuracy.'), 'Find an n_neighbors whose mean 5-fold cross-validation accuracy is at least 95%.', 'Try k around 9.', { 'params.k': 9 }, r => r.cv.mean < 0.95 ? `Mean CV accuracy is ${(r.cv.mean * 100).toFixed(1)}%.` : null, { data: 'moons', model: 'knn', params: { k: 1 }, cv: 5 }, [KK])
    ]),
    L(8, 'Pipelines', ['pipe', 'pit'], [
      C('Chaining steps', p('A <b>Pipeline</b> chains preprocessing and a model into one estimator: ' + cd('make_pipeline(StandardScaler(), KNeighborsClassifier())') + '. Calling ' + cd('fit') + ' fits each step on the training data only, and ' + cd('predict') + ' applies the same steps to new data. The docs list safety as a benefit: it helps avoid leaking statistics from the test data into the model during cross-validation.'), { cfg: Object.assign({ cv: 5 }, CUST) }),
      Q('Check', '', 'Why put StandardScaler inside the pipeline instead of scaling X first?', ['It is faster', 'The scaler is then fitted on the training folds only, so no test data leaks', 'Pipelines don\'t allow scaling', 'It changes the model type'], 1, 'Inside the pipeline, each cross-validation fold fits its own scaler on its training part.')
    ]),
    L(8, 'Final project: choose a model', ['knn', 'tree', 'ens', 'logreg'], [
      C('The brief', p('You have the two-moons data. Pick a model and tune it so that it generalises: high test accuracy and a small gap between training and test accuracy (a big gap means overfitting).')),
      T('Ship it', '', 'Reach at least 95% test accuracy, with training accuracy no more than 5 points above test accuracy.', 'LogisticRegression can\'t bend; k-NN with k around 5 to 9 works well.', { model: 'knn', 'params.k': 5 }, r => r.test.acc < 0.95 ? `Test accuracy is ${(r.test.acc * 100).toFixed(1)}%.` : r.train.acc - r.test.acc > 0.05 ? 'The gap between train and test accuracy is too big: that is overfitting.' : null, { data: 'moons', model: 'logreg', params: { k: 5, max_depth: 12, n_estimators: 10 } }, [MODEL, KK, MD, NE])
    ])
  ];
  const API = { CHAPTERS, LESSONS, SRC };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
