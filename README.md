# Harold Darku

[Open the portfolio](https://harold-darku-study-tools.spectacularbadger32.chatgpt.site/) · [About](https://harold-darku-study-tools.spectacularbadger32.chatgpt.site/about.html)

A computer engineering portfolio with three experiments that run in the browser. Draw a number, summarise notes or train a small regression model. The demos use local JavaScript and send no input to a server.

## Interactive projects

| Project | Try it | Implementation |
| --- | --- | --- |
| [Digit recognition](https://harold-darku-study-tools.spectacularbadger32.chatgpt.site/digits.html) | Draw a 7, then add a crossbar and compare the scores. | [Neural network inference](digits.js) and [Python training script](research/train.py) |
| [Text summariser](https://harold-darku-study-tools.spectacularbadger32.chatgpt.site/summariser.html) | Load the example, change the sentence count and inspect the selected lines in context. | [TextRank with TF–IDF and cosine similarity](textrank.js) |
| [Gradient descent](https://harold-darku-study-tools.spectacularbadger32.chatgpt.site/descent.html) | Compare learning rates of 0.065 and 0.250 from the same starting point. | [Mean squared error and derivatives](loss.js) and [charts](descent.js) |

The rotating plot on the home page shows the same error function used in the training demo. The height of each point represents the error for a pair of model parameters.

## Run locally

Open `index.html` in a browser or run the following command from this repository and visit [localhost](http://localhost:8000).

```sh
python -m http.server 8000
```

The pages share semantic HTML navigation, one [stylesheet](style.css) and a [theme switch](main.js). The layout uses Grid and Flexbox. The old `tools.html` address redirects to the project list. The only stored preference is the colour theme.

## Keyboard and screen reader access

- Press Tab to reach the skip link. The home plot supports pause, rotation with a slider and the device’s reduced motion preference.
- Open **Use the keyboard grid** to edit a digit. Move with the arrow keys and toggle a cell with Enter or Space. Tab leaves the grid. Each cell reports its position and ink level.
- The summariser moves focus to the result after submission. The original passage identifies selected sentences with text for screen readers as well as a highlight.
- **View chart data** pauses training and exposes the model values or the error at every step in a table.

## Test the algorithms

Use Node.js 20 or newer. The checks use built-in modules.

```sh
node research/check.cjs
```

The checks cover the ten bundled examples, probability totals, sentence ranking, duplicates and ties, the analytical gradients and all 60 available learning rates.

## Reproduce the digit model

The Python script splits 1,797 recorded digits into 1,437 training examples and 360 held-out examples with a stratified split and seed 42. It augments only the training data. A 64-input network uses 48 ReLU units and ten output scores. The script rounds the trained weights to six decimal places before evaluating and exporting them.

```sh
python -m pip install numpy==2.3.5 scipy==1.17.0 scikit-learn==1.8.0 threadpoolctl
python research/train.py
```

The exported model classified **355 of 360** held-out digits correctly (98.6%). This result applies to that split. Finger and mouse drawings can differ from the recorded digits. The ten examples in the interface come from the training split.

## Sources and licences

- E. Alpaydin and C. Kaynak, [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), UCI Machine Learning Repository (1998), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The project uses the scikit-learn subset, normalised inputs, augmented training data, exported model weights and selected 8 × 8 examples.
- Rada Mihalcea and Paul Tarau, [TextRank](https://aclanthology.org/W04-3252/) (2004). The summariser adapts graph ranking to sentence vectors with English stop words.
- [Inter](https://github.com/rsms/inter), locally hosted Latin subsets, [SIL Open Font License](assets/Inter-LICENSE.txt).
