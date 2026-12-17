# Learn Deep Learning

An interactive deep learning course: 24 lessons in 9 worlds on a night-time level map, from a single neuron to hidden layers, activation functions, loss, gradient descent and backpropagation, optimizers, regularization, vanishing gradients, softmax, convolutions, LSTMs, embeddings and attention.

- A **neural-network lab** runs in the page: a small network written from scratch (dense layers, ReLU, tanh and sigmoid, binary cross-entropy, backpropagation, mini-batches, SGD, SGD with momentum and Adam, L2 regularization and dropout, Glorot uniform initialization), seeded so every run is repeatable.
- Every change to a setting retrains the network and redraws the decision boundary, the network diagram (weights coloured by sign and size), the training and test loss per epoch, and the gradient size per layer.
- A **convolution view** shows an image, a 3×3 kernel and the feature map, with padding and stride; an **attention view** shows scaled dot-product attention weights.
- Each network shows the **matching Keras and PyTorch code** in tabs.
- Quizzes and calculation exercises (a neuron, parameter counts, cross-entropy, one backprop step, softmax, conv output sizes, max pooling, attention), plus XP, levels, streaks and badges; progress is saved in your browser.

Facts and defaults come from the Keras 3 and PyTorch documentation and source code, Google's Machine Learning Crash Course, the Deep Learning book (Goodfellow, Bengio and Courville) and "Attention Is All You Need"; every lesson links its sources. The lab is a teaching re-implementation, so its numbers differ slightly from Keras or PyTorch, but the ideas and the code carry over.
