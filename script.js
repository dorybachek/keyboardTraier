const textContainer = document.getElementById('text-container');
const startBtn = document.getElementById('start-btn');
const progressBar = document.getElementById('progress-bar');

console.log(textContainer)
console.log(textContainer.innerHTML)
console.log(startBtn)

const textToType = 'Привет, мир!';
let currentIndex = 0;

const renderText = () => {
    // 1. Очищаем контейнер
    textContainer.innerHTML = '';

    // 2. Для каждого символа строки:
    for (let i = 0; i < textToType.length; i++) {
        const span = document.createElement('span');
        span.textContent = textToType[i];
        // если это текущий символ — добавляем класс .current
        if (i === currentIndex) {
            span.classList.add('current');
        }
        // вставляем спан в контейнер
        textContainer.appendChild(span);
    }
}

startBtn.addEventListener('click', () => {
    currentIndex = 0;
    updateProgress()
    renderText();
    // Сбрасываем фокус с кнопки, чтобы дальнейшие нажатия (включая пробел) её не активировали
    startBtn.blur();
    // нечего фокусировать — просто начинаем слушать document
});

document.addEventListener('keydown', (event) => {
    // Получаем массив всех span-элементов
    const spans = textContainer.querySelectorAll('span');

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
        spans[currentIndex].classList.remove('current');
        // 2. Добавляем класс correct к нему
        spans[currentIndex].classList.add('correct');
    }
    else {
        // Добавляем красную подсветку ошибки
        spans[currentIndex].classList.add('incorrect');
        return; // не продвигаем индекс, ждём повторного ввода
    }

    // Если ввели правильно — продвигаем индекс
    currentIndex++;

    // правильно ввели → продвинули currentIndex, подсветили новый
    updateProgress();

    // Если ещё есть символы — помечаем новый текущий
    if (currentIndex < spans.length) {
        spans[currentIndex].classList.add('current');
    }
    else {
        // Всё напечатано: можно показать сообщение об окончании
        alert('Урок окончен!');
    }
});


const updateProgress = () => {
  const total = textToType.length;
  const percent = (currentIndex / total) * 100;
  progressBar.style.width = `${percent}%`;
}
