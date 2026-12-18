"""Fit the small digit classifier used in digits.html.

Data by E. Alpaydin and C. Kaynak, UCI Optical Recognition of Handwritten
Digits (1998), CC BY 4.0, https://doi.org/10.24432/C50P49.
Uses the scikit-learn subset and a separate, seeded evaluation split.
"""
from pathlib import Path
import json
import numpy as np
from scipy.ndimage import affine_transform
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from threadpoolctl import threadpool_limits

SEED = 42
BASE = Path(__file__).resolve().parents[1]
OUTPUT = (BASE / "dist" if (BASE / "dist").is_dir() else BASE) / "assets/digits-model.js"
data = load_digits()
X, y = data.data / 16, data.target
train, test = train_test_split(np.arange(len(y)), test_size=0.2,
                               stratify=y, random_state=SEED)
rng = np.random.default_rng(SEED)


def augment(row):
    """Vary the 8x8 feature grid a little to represent different strokes."""
    matrix = np.array([[rng.uniform(0.92, 1.08), rng.normal(0, 0.035)],
                       [rng.normal(0, 0.085), rng.uniform(0.9, 1.19)]])
    centre = np.array([3.5, 3.5])
    offset = centre - matrix @ centre + rng.uniform(-0.42, 0.42, 2)
    grid = affine_transform(row.reshape(8, 8), matrix, offset, order=1,
                            mode='grid-constant')
    return (grid.ravel() * rng.uniform(0.85, 1.45)).clip(0, 1)


# Split before augmenting. No copy of a held-out sample is fitted.
features = np.concatenate([X[train]] + [
    np.array([augment(row) for row in X[train]]) for _ in range(6)])
labels = np.tile(y[train], 7)
net = MLPClassifier(hidden_layer_sizes=(48,), activation="relu", alpha=0.002,
                    learning_rate_init=0.003, batch_size=128,
                    random_state=SEED, max_iter=250, tol=0.0001)
with threadpool_limits(limits=1):
    net.fit(features, labels)

# Round the exported weights first, then measure the exact shipped network.
w1, w2 = [w.round(6) for w in net.coefs_]
b1, b2 = [b.round(6) for b in net.intercepts_]
scores = np.maximum(0, X[test] @ w1 + b1) @ w2 + b2
correct = int(np.sum(scores.argmax(1) == y[test]))
print(f"{correct}/{len(test)} correct ({100*correct/len(test):.1f}%)")

# A real recorded sample for each digit allows keyboard-only testing.
examples = []
for digit in range(10):
    idx = train[y[train] == digit]
    rows = X[idx]
    typical = np.argmin(np.sum((rows - rows.mean(0))**2, axis=1))
    examples.append(data.data[idx[typical]].astype(int).tolist())
model = dict(w1=w1.tolist(), b1=b1.tolist(), w2=w2.tolist(), b2=b2.tolist(),
             examples=examples, correct=correct, tested=len(test), trained=len(train))
OUTPUT.write_text(
    '// UCI Optical Recognition of Handwritten Digits, CC BY 4.0. See README.md.\n'
    'const digitModel = ' + json.dumps(model, separators=(',', ':')) + ';\n',
    encoding="utf-8")
