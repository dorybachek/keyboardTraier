import { templateKeyboard, layoutEN, layoutRU } from "./data.js";

const textContainer = document.getElementById("text-container");
// const startBtn = document.getElementById("start-btn");
const progressBar = document.getElementById("progress-bar");
const keyboardDiv = document.getElementById("keyboard");
const selectedLangMode = document.getElementById("lang-select");
const lessonEndDiv = document.getElementById("lesson-end");
const customTextarea = document.getElementById("custom-text");
const customSubmitButton = document.getElementById("submit-custom");
const noCorrectionToggle = document.getElementById("no-correction-toggle");

let currentIndex = 0;
let layout;
let textToType = "";
let langMode = "En";
let startTime;
let is_timeStarted = false;
let is_blockedInput = true;
let textSizeMod = "medium";
let is_sessionStarted = false;
let is_lessonCompleted = false;

console.log(textContainer);
console.log(textContainer.innerHTML);
//console.log(startBtn);

const getData = async (url) => {
  const res = await fetch(url);
  const json = await res.json();
  return json;
};

const getRandomInt = (max) => {
  return Math.floor(Math.random() * max);
};

const setLangParameters = (texts) => {
  switch (langMode) {
    case "En":
      layout = layoutEN;
      break;
    case "Ru":
      layout = layoutRU;
      break;
    default:
      layout = layoutEN;
      break;
  }
  if (textSizeMod === "custom") {
    textToType = customTextarea.value.trim();
  } else {
    textToType =
      texts[langMode][textSizeMod][
        getRandomInt(texts[langMode][textSizeMod].length)
      ];
  }
};

const makeKeyboard = (templateKeyboard, layout) => {
  for (let i = 0; i < templateKeyboard.length; i++) {
    let keyDiv = document.createElement("div");
    for (let j = 0; j < templateKeyboard[0].length; j++) {
      keyDiv.classList.add(templateKeyboard[i][0][j]);
    }
    keyDiv.dataset.key = templateKeyboard[i][1];
    if (layout[i][1] === "") {
      keyDiv.textContent = layout[i][0];
    } else {
      let normalKey = document.createElement("span");
      let shiftKey = document.createElement("sup");
      normalKey.classList.add("normal");
      shiftKey.classList.add("shift");
      normalKey.textContent = layout[i][0];
      shiftKey.textContent = layout[i][1];
      keyDiv.appendChild(normalKey);
      keyDiv.appendChild(shiftKey);
    }
    keyboardDiv.appendChild(keyDiv);
  }
};

const renderText = () => {
  // 1. Очищаем контейнер
  textContainer.innerHTML = "";

  // 2. Для каждого символа строки:
  for (let i = 0; i < textToType.length; i++) {
    const span = document.createElement("span");
    span.textContent = textToType[i];
    // если это текущий символ — добавляем класс .current
    if (i === currentIndex) {
      span.classList.add("current");
    }
    // вставляем спан в контейнер
    textContainer.appendChild(span);
  }
};

const go = async () => {
  console.log("STARTED");
  const texts = await getData("./texts.json");
  is_blockedInput = false;
  is_timeStarted = false;
  is_lessonCompleted = false;
  lessonEndDiv.classList.add("hidden");
  currentIndex = 0;
  // textSizeMod = document.querySelectorAll('input[name="mode"]:checked')[0]
  //   .value;
  deleteKeyboard();
  setLangParameters(texts);
  updateProgress();
  makeKeyboard(templateKeyboard, layout);
  clearKeyboard();
  renderText();
  // Сбрасываем фокус с кнопки, чтобы дальнейшие нажатия (включая пробел) её не активировали
  //startBtn.blur();
  // нечего фокусировать — просто начинаем слушать document
};

go();

// startBtn.addEventListener("click", async () => {
//   go();
// });

noCorrectionToggle.addEventListener("click", () => {
  noCorrectionToggle.blur();
});

document.addEventListener("keydown", (event) => {
  let activeElement = document.activeElement;
  if (activeElement && activeElement === customTextarea) {
    return;
  }
  if (is_blockedInput) {
    return;
  }

  if (is_lessonCompleted && (event.key === " " || event.key === "Enter")) {
    is_blockedInput = true;
    // Вместо alert — покажем stats и кнопку
    const duration = (Date.now() - startTime) / 1000; // в секундах
    const chars = textToType.length;
    const cpm = Math.round(chars / (duration / 60));
    let errors = textContainer.querySelectorAll(".incorrect");
    stats.textContent = `Ошибок: ${errors.length}, Скорость: ${cpm} CPM`;
    lessonEndDiv.classList.remove("hidden");

    // Всё напечатано: можно показать сообщение об окончании
    clearKeyboard();
    updateProgress();
    return;
  }

  if (!is_timeStarted && event.key.length === 1) {
    startTime = Date.now();
    is_timeStarted = true;
  }

  // Если нажали Backspace — обрабатываем корректировку
  if (event.key === "Backspace") {
    if (noCorrectionToggle.checked) {
      event.preventDefault();
      return;
    }
    event.preventDefault(); // чтобы браузер не перемещал фокус
    const spans = textContainer.querySelectorAll("span");

    // Если можно откатиться назад
    if (currentIndex > 0) {
      // Снимаем подчёркивание со старого текущего
      spans[currentIndex]?.classList.remove("current");

      // Возвращаем индекс назад
      currentIndex--;

      // Сбросим стили правильности у этого символа
      spans[currentIndex].classList.remove("correct", "incorrect");

      // Подчеркнём его как текущий
      spans[currentIndex].classList.add("current");

      // Обновим прогресс‑бар
      updateProgress();
    }
    return; // дальше по этой клавише не идём
  }

  // Получаем массив всех span-элементов
  const spans = textContainer.querySelectorAll("span");

  // Если курсор вышел за пределы текста — ничего не делаем
  if (currentIndex >= spans.length) return;

  // Символ, который ожидаем
  const expectedChar = spans[currentIndex].textContent;
  // Введённый символ (event.key вернёт строку длины 1 или имена клавиш типа 'Shift')
  const pressedKey = event.key;

  // Если ключ «не символ» (например, "Shift", "Control", "ArrowLeft" и т.п.) — выходим
  if (pressedKey.length !== 1) return;

  // Сравнение: возможно, нужно проверить регистр?
  if (pressedKey === expectedChar) {
    // 1. Убираем класс current у старого спана
    spans[currentIndex].classList.remove("current");
    // 2. Добавляем класс correct к нему
    spans[currentIndex].classList.add("correct");
  } else {
    // 1. Убираем класс current у старого спана
    spans[currentIndex].classList.remove("current");
    // 2. Добавляем класс incorrect к нему
    spans[currentIndex].classList.add("incorrect");
  }

  // Если ввели правильно — продвигаем индекс
  currentIndex++;

  // правильно ввели → продвинули currentIndex, подсветили новый
  updateProgress();

  // Если ещё есть символы — помечаем новый текущий
  if (currentIndex < spans.length) {
    spans[currentIndex].classList.add("current");
    is_lessonCompleted = false;
  } else {
    is_lessonCompleted = true;
  }
});

const updateProgress = () => {
  const total = textToType.length;
  const percent = (currentIndex / total) * 100;
  progressBar.style.width = `${percent}%`;
};

document.addEventListener("keydown", (event) => {
  const keyDiv = document.querySelector(`.key[data-key="${event.code}"]`);
  if (!keyDiv) return; // если нет такой клавиши в раскладке — игнор
  keyDiv.classList.add("active");
});

document.addEventListener("keyup", (event) => {
  const keyDiv = document.querySelector(`.key[data-key="${event.code}"]`);
  if (!keyDiv) return;
  keyDiv.classList.remove("active");
});

const clearKeyboard = () => {
  document
    .querySelectorAll("#keyboard .key.active")
    .forEach((keyDiv) => keyDiv.classList.remove("active"));
};

selectedLangMode.addEventListener("change", (event) => {
  langMode = event.target.value;
  console.log(langMode);
  selectedLangMode.blur();
  go();
});

const deleteKeyboard = () => {
  const children = keyboardDiv.querySelectorAll("#keyboard > .key");
  for (let i = 0; i < children.length; i++) {
    keyboardDiv.removeChild(children[i]);
  }
};

document
  .querySelectorAll('input[type="radio"][name="mode"]')
  .forEach((button) => {
    button.addEventListener("click", () => {
      if (button.checked) {
        textSizeMod = button.value;
        button.blur();
        console.log(textSizeMod);
      }
      if (textSizeMod === "custom") {
        if (customTextarea.classList.contains("hidden")) {
          customTextarea.classList.remove("hidden");
        }
        if (customSubmitButton.classList.contains("hidden")) {
          customSubmitButton.classList.remove("hidden");
        }
        // Очищаем контейнер
        textContainer.innerHTML = "";
      } else {
        if (!customTextarea.classList.contains("hidden")) {
          customTextarea.classList.add("hidden");
        }
        if (!customSubmitButton.classList.contains("hidden")) {
          customSubmitButton.classList.add("hidden");
        }
        go();
      }
    });
  });

customSubmitButton.addEventListener("click", () => {
  go();
  if (!customTextarea.classList.contains("hidden")) {
    customTextarea.classList.add("hidden");
  }
  if (!customSubmitButton.classList.contains("hidden")) {
    customSubmitButton.classList.add("hidden");
  }
  customSubmitButton.blur();
});
