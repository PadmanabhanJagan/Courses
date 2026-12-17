/* Learn Deep Learning: lessons. Facts follow the Keras 3 and PyTorch documentation and source code, Google's Machine
   Learning Crash Course, the Deep Learning book (Goodfellow, Bengio, Courville) and "Attention Is All You Need";
   each lesson links its sources. */
(function (root) {
  const PT = (t, n) => [`${t} · PyTorch docs`, `https://docs.pytorch.org/docs/stable/generated/${n}.html`];
  const KS = (t, path) => [`${t} · Keras docs`, `https://keras.io/${path}`];
  const SRC = {
    mlcc: ['Neural networks · Google Machine Learning Crash Course', 'https://developers.google.com/machine-learning/crash-course/neural-networks'],
    book: ['Deep Learning (Goodfellow, Bengio, Courville), free online', 'https://www.deeplearningbook.org/'],
    attn: ['Attention Is All You Need (Vaswani et al., 2017)', 'https://arxiv.org/abs/1706.03762'],
    kDense: KS('Dense layer', 'api/layers/core_layers/dense/'), kAdam: KS('Adam optimizer', 'api/optimizers/adam/'), kDrop: KS('Dropout layer', 'api/layers/regularization_layers/dropout/'),
    kFit: KS('Model training APIs (compile, fit)', 'api/models/model_training_apis/'), kConv: KS('Conv2D layer', 'api/layers/convolution_layers/convolution2d/'), kEmb: KS('Embedding layer', 'api/layers/core_layers/embedding/'),
    kES: KS('EarlyStopping callback', 'api/callbacks/early_stopping/'), kTL: KS('Transfer learning & fine-tuning guide', 'guides/transfer_learning/'),
    tLinear: PT('nn.Linear', 'torch.nn.Linear'), tAdam: PT('optim.Adam', 'torch.optim.Adam'), tSGD: PT('optim.SGD', 'torch.optim.SGD'), tCE: PT('nn.CrossEntropyLoss', 'torch.nn.CrossEntropyLoss'), tBCE: PT('nn.BCEWithLogitsLoss', 'torch.nn.BCEWithLogitsLoss'),
    tDrop: PT('nn.Dropout', 'torch.nn.Dropout'), tConv: PT('nn.Conv2d', 'torch.nn.Conv2d'), tPool: PT('nn.MaxPool2d', 'torch.nn.MaxPool2d'), tBN: PT('nn.BatchNorm1d', 'torch.nn.BatchNorm1d'), tLSTM: PT('nn.LSTM', 'torch.nn.LSTM'),
    tSDPA: PT('scaled_dot_product_attention', 'torch.nn.functional.scaled_dot_product_attention'), tEmb: PT('nn.Embedding', 'torch.nn.Embedding'),
    tOpt: ['Optimizing model parameters · PyTorch tutorials', 'https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html']
  };
  const CHAPTERS = ['Neural network basics', 'Why depth works', 'Training', 'Optimizers', 'Generalization', 'Deep network problems', 'Multi-class outputs', 'CNNs and sequences', 'Transformers & practice'];
  const C = (t, b, x = {}) => ({ k: 'concept', t, b, ...x });
  const T = (t, b, goal, hint, sol, chk, cfg, ctl, x = {}) => ({ k: 'try', t, b, goal, hint, sol, chk, cfg, ctl, ...x });
  const Q = (t, b, q, opts, ans, why, x = {}) => ({ k: 'try', t, b, goal: 'Answer the question below.', hint: x.hint || 'Read the explanation above again.', tool: { q, opts, ans, why }, ...x });
  const K = (t, b, fields, x = {}) => ({ k: 'try', t, b, goal: 'Work out the answers and press Check.', hint: x.hint || 'Use the formulas above.', calc: fields, ...x });
  const L = (c, t, src, steps) => ({ c, t, src: src.map(k => SRC[k]), steps });
  const p = s => `<p>${s}</p>`;
  const cd = s => `<code>${s}</code>`;
  /* controls: [path, label, kind, ...] · range: min, max, step · list: values · select: [value, text] pairs */
  const LAYERS = ['layers', 'hidden layers', 'range', 0, 3, 1], NEUR = ['neurons', 'neurons per layer', 'range', 1, 16, 1];
  const ACTS = ['act', 'activation', 'select', [['relu', 'ReLU'], ['tanh', 'tanh'], ['sigmoid', 'sigmoid'], ['linear', 'linear (none)']]];
  const OPT = ['opt', 'optimizer', 'select', [['sgd', 'SGD'], ['momentum', 'SGD with momentum 0.9'], ['adam', 'Adam']]];
  const LR = ['lr', 'learning rate', 'list', [0.0001, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10]];
  const BATCH = ['batch', 'batch size', 'list', [1, 4, 8, 16, 32, 64]], EPOCHS = ['epochs', 'epochs', 'range', 10, 300, 10];
  const L2 = ['l2', 'L2 strength', 'list', [0, 0.0001, 0.001, 0.003, 0.01, 0.03]], DROP = ['dropout', 'dropout rate', 'range', 0, 0.5, 0.1];
  const KERN = ['kernel', 'kernel', 'select', [['identity', 'identity'], ['blur', 'blur (box)'], ['vertical', 'vertical edge'], ['horizontal', 'horizontal edge']]];
  const PAD = ['pad', 'padding', 'range', 0, 2, 1], STRIDE = ['stride', 'stride', 'range', 1, 3, 1];
  const NET = (o = {}) => Object.assign({ data: 'circle', layers: 1, neurons: 4, act: 'relu', opt: 'adam', lr: 0.03, batch: 16, epochs: 100, l2: 0, dropout: 0 }, o);
  const CONV = (o = {}) => Object.assign({ view: 'conv', kernel: 'vertical', pad: 0, stride: 1 }, o);
  const NOISY = NET({ data: 'noisy', layers: 3, neurons: 16, epochs: 300, lr: 0.01 });
  const pc = v => (v * 100).toFixed(1) + '%';

  const LESSONS = [
    /* ---------- 1. Neural network basics ---------- */
    L(0, 'What deep learning is', ['mlcc', 'book'], [
      C('Layers of simple units', p('<b>Deep learning</b> is machine learning with <b>neural networks</b> that have several layers. Each layer turns its input into a new representation, and later layers build on earlier ones, so the network can learn complex patterns (curves, shapes in images, meaning in text) from examples.') + p('The canvas shows a small network that has learned to separate two classes of points arranged in a circle. Every number in it was learned by training, which you will do yourself in this course.'), { cfg: NET() }),
      Q('Check', '', 'What makes a neural network "deep"?', ['It uses a GPU', 'It has several layers between input and output', 'It has more than 1,000 training examples', 'It uses Python'], 1, 'Depth means stacked layers (hidden layers) between the input and the output.')
    ]),
    L(0, 'The artificial neuron', ['mlcc', 'kDense'], [
      C('Weighted sum, then activation', p('A neuron multiplies each input by a <b>weight</b>, adds a <b>bias</b>, and passes the result through an <b>activation function</b>: ' + cd('output = activation(w₁x₁ + w₂x₂ + … + b)') + '. A Keras ' + cd('Dense') + ' layer is many neurons side by side; its docs give the same formula: ' + cd('output = activation(dot(input, kernel) + bias)') + ', where the kernel is the weight matrix.')),
      K('Compute one neuron', p('Inputs x = (2, 1), weights w = (0.5, −1), bias b = 0.5. ReLU(z) = max(0, z); sigmoid(z) = 1 / (1 + e^(−z)), and e^(−0.5) ≈ 0.6065.'), [{ label: 'weighted sum z', ans: 0.5, tol: 0.001 }, { label: 'ReLU(z)', ans: 0.5, tol: 0.001 }, { label: 'sigmoid(z)', ans: 0.622, tol: 0.003 }], { hint: 'z = 0.5×2 + (−1)×1 + 0.5. sigmoid(0.5) = 1 / 1.6065.' })
    ]),
    L(0, 'Layers and parameters', ['kDense', 'tLinear'], [
      C('Counting weights', p('A dense layer from m inputs to n neurons has an m × n weight matrix plus n biases: <b>m·n + n</b> parameters. The network on the canvas lists its layer sizes and total parameters. In PyTorch the same layer is ' + cd('nn.Linear(m, n)') + '; in Keras it is ' + cd('layers.Dense(n)') + '.'), { cfg: NET({ layers: 2, neurons: 8 }) }),
      K('Count them', p('A network has 2 inputs, two hidden layers of 8 neurons, and 1 output (2 → 8 → 8 → 1).'), [{ label: 'parameters in the first layer (2 → 8)', ans: 24, tol: 0 }, { label: 'parameters in the second layer (8 → 8)', ans: 72, tol: 0 }, { label: 'total parameters', ans: 105, tol: 0 }], { hint: '2×8 + 8 = 24; 8×8 + 8 = 72; the output layer is 8×1 + 1 = 9.' })
    ]),

    /* ---------- 2. Why depth works ---------- */
    L(1, 'A straight line isn\'t enough', ['mlcc'], [
      C('No hidden layer', p('With <b>zero hidden layers</b>, the network is just one sigmoid neuron: logistic regression. Its decision boundary is a straight line, so it handles two separate blobs well, but no line can split a circle from the ring around it.'), { cfg: NET({ data: 'blobs', layers: 0 }), ctl: [['data', 'dataset', 'select', [['blobs', 'Two blobs'], ['circle', 'Circle'], ['xor', 'XOR']]]] }),
      T('Add a hidden layer', p('The circle data needs a curved boundary.'), 'Add hidden layers and neurons until test accuracy reaches at least 95%.', 'One hidden layer with 4 neurons is enough.', { layers: 1, neurons: 4 }, r => r.last.val_acc < 0.95 ? `Test accuracy is ${pc(r.last.val_acc)}.` : null, NET({ layers: 0 }), [LAYERS, NEUR])
    ]),
    L(1, 'Activation functions', ['mlcc', 'book'], [
      C('Why non-linearity', p('Without an activation function, stacked layers collapse into one linear function: a line again, however deep the network. Common choices:') + '<p>• <b>ReLU</b>: max(0, z). Simple and fast; the usual default for hidden layers.<br>• <b>tanh</b>: squashes to −1…1.<br>• <b>sigmoid</b>: squashes to 0…1; used for a yes/no output.</p>' + p('Note that Keras ' + cd('Dense') + ' has ' + cd('activation=None') + ' by default, meaning linear, so you must set one.')),
      T('Make it bend', p('This network has two hidden layers, but its activation is linear.'), 'Pick an activation that lets the network reach 95% test accuracy.', 'Any non-linear activation works; ReLU is the usual choice.', { act: 'relu' }, (r, c) => c.act === 'linear' ? 'A linear activation still draws a straight line.' : r.last.val_acc < 0.95 ? `Test accuracy is ${pc(r.last.val_acc)}.` : null, NET({ layers: 2, act: 'linear' }), [ACTS]),
      Q('Check', '', 'What does ReLU output for an input of −3?', ['−3', '0', '3', '0.047'], 1, 'ReLU(z) = max(0, z), so negative inputs become 0.')
    ]),

    /* ---------- 3. Training ---------- */
    L(2, 'Loss functions', ['tBCE', 'kFit'], [
      C('Measuring how wrong', p('Training needs a single number to minimise: the <b>loss</b>. For yes/no outputs the standard loss is <b>binary cross-entropy</b>: ' + cd('−[y·ln(p) + (1−y)·ln(1−p)]') + ', where p is the predicted probability of class 1. Confident wrong answers cost a lot. For numbers, mean squared error is common.') + p('The chart on the canvas shows the loss on the training and test data after every epoch.'), { cfg: NET() }),
      K('Cross-entropy', p('The model predicts p = 0.8 for class 1. ln(0.8) ≈ −0.223, ln(0.2) ≈ −1.609.'), [{ label: 'loss if the true label is 1', ans: 0.223, tol: 0.002 }, { label: 'loss if the true label is 0', ans: 1.609, tol: 0.002 }], { hint: 'Label 1: −ln(0.8). Label 0: −ln(1 − 0.8).' })
    ]),
    L(2, 'Gradient descent and learning rate', ['tSGD', 'book'], [
      C('Walking downhill', p('Training repeats: compute the loss, find the <b>gradient</b> (the direction in which each weight would increase the loss), and step the other way: ' + cd('w = w − learning_rate × gradient') + '. That is <b>stochastic gradient descent</b> (SGD).') + p('The <b>learning rate</b> sets the step size. Too small and training crawls; too large and it overshoots and never settles.')),
      T('Tune the step size', p('This network uses plain SGD for 100 epochs.'), 'Choose a learning rate that reaches 95% test accuracy.', 'Try 0.1 or 0.3, then see what 10 does.', { lr: 0.3 }, r => r.last.val_acc < 0.95 ? `Test accuracy is ${pc(r.last.val_acc)}. ${r.last.loss > r.hist[0].loss ? 'The loss went up: the steps are too big.' : 'The loss is falling too slowly or settling badly.'}` : null, NET({ neurons: 8, opt: 'sgd', lr: 0.001 }), [LR]),
      Q('Check', p('With a learning rate of 10 the loss jumps around and ends higher than it started.'), 'What should you do?', ['Train for more epochs', 'Lower the learning rate', 'Add more data', 'Remove the hidden layer'], 1, 'Divergence means the steps are too big.')
    ]),
    L(2, 'Backpropagation', ['book', 'tOpt'], [
      C('The chain rule', p('A network has thousands of weights. <b>Backpropagation</b> computes every gradient efficiently by applying the chain rule from the output backwards, layer by layer, reusing each layer\'s result for the one before it. In PyTorch, ' + cd('loss.backward()') + ' runs it and stores each gradient in the parameter\'s ' + cd('.grad') + '.')),
      K('One step by hand', p('One weight, one example: prediction = w·x, loss = (prediction − y)². Start with w = 2, x = 3, y = 4 and a learning rate of 0.01. The derivative is dloss/dw = 2·(w·x − y)·x.'), [{ label: 'prediction', ans: 6, tol: 0.001 }, { label: 'loss', ans: 4, tol: 0.001 }, { label: 'gradient dloss/dw', ans: 12, tol: 0.001 }, { label: 'new w after one step', ans: 1.88, tol: 0.001 }], { hint: 'Gradient = 2·(6 − 4)·3. New w = 2 − 0.01 × 12.' })
    ]),
    L(2, 'Batches and epochs', ['kFit'], [
      C('Mini-batches', p('Computing the gradient on all the data for every step is slow, and one example at a time is noisy. Training uses <b>mini-batches</b>: each step looks at ' + cd('batch_size') + ' examples. One pass through the whole training set is an <b>epoch</b>. Keras ' + cd('model.fit') + ': "If unspecified, batch_size will default to 32."') + p('Change the batch size and watch the loss curve: small batches give more, noisier steps per epoch.'), { cfg: NET({ opt: 'sgd', lr: 0.1, neurons: 8 }), ctl: [BATCH] }),
      K('Count the steps', p('You train on 1,000 examples with batch_size = 32 for 10 epochs. The last batch of each epoch is smaller.'), [{ label: 'steps (batches) per epoch', ans: 32, tol: 0 }, { label: 'steps in total', ans: 320, tol: 0 }], { hint: '1000 / 32 = 31.25, so 31 full batches and one of 8.' })
    ]),

    /* ---------- 4. Optimizers ---------- */
    L(3, 'Momentum and Adam', ['kAdam', 'tAdam', 'tSGD'], [
      C('Smarter steps', p('<b>Momentum</b> keeps a running velocity, so steps build up speed in a consistent direction. Keras SGD: ' + cd('velocity = momentum * velocity - learning_rate * g') + ', then ' + cd('w = w + velocity') + '.') + p('<b>Adam</b> keeps running averages of the gradient and of its square, and gives each weight its own step size. Defaults: Keras ' + cd('Adam(learning_rate=0.001, beta_1=0.9, beta_2=0.999, epsilon=1e-7)') + '; PyTorch ' + cd('Adam(lr=1e-3, betas=(0.9, 0.999), eps=1e-8)') + '.')),
      T('Race the optimizers', p('Only 30 epochs, learning rate 0.01.'), 'Pick the optimizer that reaches 95% test accuracy within the 30 epochs.', 'Compare all three; one adapts its step size per weight.', { opt: 'adam' }, r => r.last.val_acc < 0.95 ? `Test accuracy is ${pc(r.last.val_acc)} after 30 epochs.` : null, NET({ neurons: 8, opt: 'sgd', lr: 0.01, epochs: 30 }), [OPT]),
      Q('Check', '', 'What is the default learning rate of keras.optimizers.Adam?', ['0.1', '0.01', '0.001', '1e-7'], 2, 'learning_rate=0.001 (PyTorch\'s Adam also defaults to lr=1e-3).')
    ]),

    /* ---------- 5. Generalization ---------- */
    L(4, 'Overfitting', ['book', 'kES'], [
      C('Memorising noise', p('This dataset is small (80 points) and 12% of the labels are flipped at random. A big network (3 layers of 16 neurons) trained for 300 epochs learns the noise: training accuracy reaches 100%, but the <b>test loss</b> starts rising after about 33 epochs while the training loss keeps falling. That gap is <b>overfitting</b>.'), { cfg: NOISY }),
      Q('Check', '', 'Training loss keeps falling, but test loss has been rising for 100 epochs. What is happening?', ['Underfitting', 'Overfitting', 'The learning rate is too small', 'The data has no labels'], 1, 'The model fits the training set better and better while getting worse on new data.')
    ]),
    L(4, 'L2, dropout and early stopping', ['kDrop', 'tDrop', 'kES'], [
      C('Three fixes', '<p>• <b>L2 regularization</b> adds ' + cd('l2 × sum(w²)') + ' to the loss (Keras ' + cd('regularizers.L2') + '), pulling weights toward zero.<br>• <b>Dropout</b> randomly sets a fraction of a layer\'s outputs to 0 during training; Keras: "Inputs not set to 0 are scaled up by 1 / (1 - rate)". It is off at prediction time.<br>• <b>Early stopping</b> stops when the validation loss stops improving. Keras ' + cd('EarlyStopping') + ' monitors ' + cd('"val_loss"') + ' with ' + cd('patience=0') + ' and ' + cd('restore_best_weights=False') + ' by default.</p>'),
      T('Tame the big network', p('Same overfitting network as before.'), 'Bring the final test loss down to 0.6 or less.', 'Try an L2 strength of 0.01, or stop training much earlier (about 40 epochs).', { l2: 0.01 }, r => r.last.val_loss > 0.6 ? `Test loss is ${r.last.val_loss.toFixed(3)}.` : null, NOISY, [L2, DROP, EPOCHS]),
      Q('Check', '', 'When is dropout active?', ['Only during training', 'Only during prediction', 'Always', 'Only on the output layer'], 0, 'Keras and PyTorch apply dropout only in training mode; at inference the layer passes values through.')
    ]),

    /* ---------- 6. Deep network problems ---------- */
    L(5, 'Vanishing gradients', ['book'], [
      C('Signals that fade', p('The sigmoid\'s slope is at most 0.25. Backpropagation multiplies one such slope per layer, so in a deep sigmoid network the gradients reaching the first layers become tiny and those layers barely learn. The bar chart shows the average gradient size per layer in the first training step.') + p('ReLU has a slope of exactly 1 for positive inputs, which is a big reason it became the default.'), { cfg: NET({ layers: 3, neurons: 8, act: 'sigmoid', opt: 'sgd', lr: 0.3, epochs: 50 }) }),
      T('Wake up the first layers', p('A 3-hidden-layer sigmoid network with SGD makes no progress in 50 epochs.'), 'Change the activation so the network reaches 95% test accuracy.', 'Try ReLU or tanh and compare the gradient bars.', { act: 'relu' }, r => r.last.val_acc < 0.95 ? `Test accuracy is ${pc(r.last.val_acc)}.` : null, NET({ layers: 3, neurons: 8, act: 'sigmoid', opt: 'sgd', lr: 0.3, epochs: 50 }), [ACTS])
    ]),
    L(5, 'Initialization and batch norm', ['kDense', 'tBN'], [
      C('Starting well', p('Weights start random but carefully scaled. Keras ' + cd('Dense') + ' uses <b>Glorot uniform</b> by default: values in [−limit, limit] with ' + cd('limit = sqrt(6 / (fan_in + fan_out))') + ', and zero biases. PyTorch ' + cd('nn.Linear') + ' draws from U(−√k, √k) with k = 1/in_features.') + p('<b>Batch normalization</b> normalises a layer\'s inputs over each mini-batch and then rescales them: ' + cd('y = (x − E[x]) / sqrt(Var[x] + ε) × γ + β') + ', which keeps signals in a healthy range and often speeds training.')),
      K('Glorot limit', p('A Dense layer with 2 inputs and 8 outputs.'), [{ label: 'limit = sqrt(6 / (2 + 8))', ans: 0.775, tol: 0.002 }], { hint: 'sqrt(0.6)' })
    ]),

    /* ---------- 7. Multi-class outputs ---------- */
    L(6, 'Softmax and cross-entropy', ['tCE', 'book'], [
      C('More than two classes', p('For k classes the output layer has k neurons. Their raw scores (<b>logits</b>) go through <b>softmax</b>: ' + cd('softmax(zᵢ) = e^zᵢ / Σ e^zⱼ') + ', giving probabilities that add up to 1. The loss is the cross-entropy ' + cd('−ln(p of the true class)') + '.')),
      K('Softmax by hand', p('Logits for (cat, dog, bird) are (2, 1, 0). e² ≈ 7.389, e¹ ≈ 2.718, e⁰ = 1.'), [{ label: 'p(cat)', ans: 0.665, tol: 0.003 }, { label: 'p(dog)', ans: 0.245, tol: 0.003 }, { label: 'p(bird)', ans: 0.09, tol: 0.003 }, { label: 'loss if the image is a cat', ans: 0.408, tol: 0.004 }], { hint: 'The sum is 11.107; p(cat) = 7.389 / 11.107; loss = −ln(0.665).' })
    ]),
    L(6, 'Logits in PyTorch', ['tCE', 'tBCE'], [
      C('Don\'t apply softmax twice', p('PyTorch\'s ' + cd('nn.CrossEntropyLoss') + ' takes raw logits and applies log-softmax itself. ' + cd('nn.BCEWithLogitsLoss') + ' "combines a Sigmoid layer and the BCELoss in one single class", which is more numerically stable. So the last layer of a PyTorch classifier usually has no activation. In Keras you often put ' + cd('activation="sigmoid"') + ' (or softmax) on the last layer and use ' + cd('"binary_crossentropy"') + '. The code cards on the canvas show both styles.'), { cfg: NET({ layers: 2, neurons: 8 }) }),
      Q('Check', '', 'Your PyTorch model ends in nn.Softmax and you train with nn.CrossEntropyLoss. What is wrong?', ['Nothing', 'Softmax is applied twice, because the loss expects raw logits', 'CrossEntropyLoss needs a sigmoid', 'Softmax must come before the first layer'], 1, 'CrossEntropyLoss already includes log-softmax, so remove the final nn.Softmax.')
    ]),

    /* ---------- 8. CNNs and sequences ---------- */
    L(7, 'Convolutions', ['tConv', 'kConv'], [
      C('Sliding filters', p('Images have structure: nearby pixels belong together. A <b>convolutional layer</b> slides a small grid of weights (a <b>kernel</b> or filter) over the image and computes a weighted sum at each position, producing a <b>feature map</b>. The same kernel is used everywhere, so a CNN needs far fewer weights than a dense layer and finds a pattern wherever it appears.') + p('PyTorch gives the output size as ' + cd('⌊(H + 2·padding − kernel_size) / stride⌋ + 1') + ' (with dilation 1). Keras ' + cd('Conv2D') + ' defaults to ' + cd('padding="valid"') + ' (no padding) and ' + cd('strides=(1, 1)') + '.'), { cfg: CONV(), ctl: [KERN, STRIDE] }),
      T('Keep the size', p('The 8×8 image shrinks to 6×6 after a 3×3 kernel with no padding.'), 'Set the padding so the feature map is 8×8 again.', 'Use the formula: (8 + 2·padding − 3) / 1 + 1 = 8.', { pad: 1 }, r => r.out.length !== 8 ? `The feature map is ${r.out.length}×${r.out[0].length}.` : null, CONV(), [PAD, STRIDE]),
      K('Output sizes', p('Use ⌊(H + 2·padding − kernel_size) / stride⌋ + 1.'), [{ label: '28×28 input, 5×5 kernel, stride 1, padding 0 → size', ans: 24, tol: 0 }, { label: '32×32 input, 3×3 kernel, stride 2, padding 1 → size', ans: 16, tol: 0 }], { hint: '(28 − 5)/1 + 1; ⌊(32 + 2 − 3)/2⌋ + 1 = 15 + 1.' })
    ]),
    L(7, 'Feature detectors and pooling', ['tConv', 'tPool'], [
      T('Find the edges', p('The image has a bright vertical stripe. Each kernel is a different detector.'), 'Choose the kernel that responds strongly to the stripe\'s left and right edges.', 'Edges are where brightness changes from left to right.', { kernel: 'vertical' }, (r, c) => c.kernel !== 'vertical' ? 'That kernel doesn\'t pick out left-right changes.' : null, CONV({ kernel: 'identity', pad: 1 }), [KERN]),
      C('Pooling', p('A CNN learns its kernels during training: early layers end up detecting edges and colours, later layers combine them into textures, parts and objects. Between convolutions, <b>max pooling</b> (' + cd('nn.MaxPool2d(2)') + ') keeps the largest value in each 2×2 block, halving the size and making the features less sensitive to small shifts.')),
      K('Max pool 2×2', p('Pool this 4×4 feature map with 2×2 blocks and stride 2:<br><code>1 3 2 0</code><br><code>4 2 1 1</code><br><code>0 1 5 6</code><br><code>2 2 7 1</code>'), [{ label: 'top-left', ans: 4, tol: 0 }, { label: 'top-right', ans: 2, tol: 0 }, { label: 'bottom-left', ans: 2, tol: 0 }, { label: 'bottom-right', ans: 7, tol: 0 }], { hint: 'Top-left block is 1, 3, 4, 2.' })
    ]),
    L(7, 'Transfer learning', ['kTL'], [
      C('Reuse a trained network', p('Training a big CNN from scratch needs a lot of data. <b>Transfer learning</b> takes a model trained on a large dataset, <b>freezes</b> its layers (' + cd('layer.trainable = False') + ' in Keras), and trains a small new head on your data. Optionally you then <b>fine-tune</b>: unfreeze some layers and train again with a very low learning rate (the Keras guide uses ' + cd('Adam(1e-5)') + '). The guide also notes BatchNormalization layers should stay in inference mode while fine-tuning.')),
      Q('Check', '', 'Why use a very low learning rate when fine-tuning?', ['To train faster', 'So the large pretrained weights are adjusted gently instead of being wrecked', 'Because frozen layers need it', 'It is required by Keras'], 1, 'Big steps would destroy the useful features learned on the large dataset.')
    ]),
    L(7, 'RNNs and LSTMs', ['tLSTM', 'book'], [
      C('Memory over time', p('Text, audio and time series are <b>sequences</b>. A <b>recurrent neural network</b> (RNN) reads one step at a time and carries a hidden state forward. Plain RNNs struggle with long sequences (the gradients vanish through time). An <b>LSTM</b> adds gates; PyTorch\'s ' + cd('nn.LSTM') + ' computes an input gate i, a forget gate f, a candidate g and an output gate o at each step, and the forget gate decides how much of the old cell state to keep.')),
      Q('Check', '', 'In an LSTM, which gate decides how much of the previous cell state to keep?', ['The input gate', 'The forget gate', 'The output gate', 'The softmax'], 1, 'The forget gate f multiplies the old cell state.')
    ]),

    /* ---------- 9. Transformers & practice ---------- */
    L(8, 'Embeddings', ['tEmb', 'kEmb'], [
      C('Words as vectors', p('Networks need numbers. An <b>embedding layer</b> maps each token id to a learned vector: ' + cd('nn.Embedding(num_embeddings, embedding_dim)') + ' in PyTorch, ' + cd('layers.Embedding(input_dim, output_dim)') + ' in Keras. Training moves tokens used in similar ways close together in this vector space.')),
      Q('Check', '', 'What does an embedding layer take as input?', ['Images', 'Integer token ids', 'Probabilities', 'Gradients'], 1, 'It looks up a vector for each integer index.')
    ]),
    L(8, 'Attention', ['attn', 'tSDPA'], [
      C('Looking at every token', p('The <b>Transformer</b> ("Attention Is All You Need", 2017) dropped recurrence and uses <b>attention</b>: each token builds a query q, and every token offers a key k and a value v. Scaled dot-product attention is ' + cd('softmax(QKᵀ / √d_k) · V') + ': each output is a weighted mix of the values, weighted by how well the query matches each key. PyTorch\'s ' + cd('scaled_dot_product_attention') + ' uses the scale 1/√(query size).') + p('The canvas shows attention weights for three tokens.'), { view: 'attn' }),
      K('Attention by hand', p('One query q = (1, 0). Two keys k₁ = (1, 0), k₂ = (0, 1), so d_k = 2. Values v₁ = (10, 0), v₂ = (0, 10). √2 ≈ 1.414 and e^0.707 ≈ 2.028.'), [{ label: 'weight on token 1', ans: 0.67, tol: 0.003 }, { label: 'weight on token 2', ans: 0.33, tol: 0.003 }, { label: 'first number of the output', ans: 6.7, tol: 0.03 }], { hint: 'Scores: 1/1.414 = 0.707 and 0. Weights: 2.028/3.028 and 1/3.028.' })
    ]),
    L(8, 'The training loop in code', ['tOpt', 'kFit'], [
      C('Keras and PyTorch', p('Keras hides the loop: ' + cd('model.compile(optimizer, loss, metrics)') + ' then ' + cd('model.fit(X, y, batch_size, epochs, validation_data)') + '. In PyTorch you write it: for each batch, compute the loss, call ' + cd('optimizer.zero_grad()') + ', ' + cd('loss.backward()') + ' and ' + cd('optimizer.step()') + '. Call ' + cd('model.train()') + ' before training and ' + cd('model.eval()') + ' before evaluating, so layers like dropout and batch norm behave correctly. Use the tabs on the code card to compare.'), { cfg: NET({ layers: 2, neurons: 8, dropout: 0.1 }) }),
      Q('Check', '', 'Why call optimizer.zero_grad() on every batch in PyTorch?', ['To reset the weights', 'Because gradients accumulate in .grad by default, so old ones must be cleared', 'To save memory only', 'It sets the learning rate to zero'], 1, 'backward() adds to existing gradients; without clearing, batches would mix.'),
      Q('Check', '', 'Which call switches dropout off for evaluation in PyTorch?', ['model.train()', 'model.eval()', 'optimizer.step()', 'torch.no_grad() alone'], 1, 'model.eval() puts layers into inference mode; no_grad only stops gradient tracking.')
    ]),
    L(8, 'Final project: the spiral', ['mlcc', 'kFit'], [
      C('The brief', p('Two interleaved spirals are hard: the boundary winds around twice. Design and train a network that classifies held-out spiral points well.')),
      T('Ship it', '', 'Reach at least 90% test accuracy on the spiral.', 'Two hidden layers of about 12 ReLU neurons with Adam (learning rate 0.03) for 100 epochs works.', { layers: 2, neurons: 12 }, r => r.last.val_acc < 0.9 ? `Test accuracy is ${pc(r.last.val_acc)}.` : null, NET({ data: 'spiral', layers: 1, neurons: 4 }), [LAYERS, NEUR, ACTS, OPT, LR, EPOCHS])
    ])
  ];
  const API = { CHAPTERS, LESSONS, SRC };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.COURSE = API;
})(this);
