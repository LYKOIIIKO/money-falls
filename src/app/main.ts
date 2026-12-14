import './styles.css';
import { createGame } from './game';
import { roundEvents } from '../features/round/roundEvents';
import { remainingSeconds } from '../features/round/roundState';

const scoreElement = document.querySelector<HTMLElement>('#score')!;
const timeElement = document.querySelector<HTMLElement>('#time')!;
const resultScoreElement = document.querySelector<HTMLElement>('#result-score')!;
const statusElement = document.querySelector<HTMLElement>('#status')!;
const startPanel = document.querySelector<HTMLElement>('#start-panel')!;
const resultPanel = document.querySelector<HTMLElement>('#result-panel')!;
const startButton = document.querySelector<HTMLButtonElement>('#start-button')!;
const retryButton = document.querySelector<HTMLButtonElement>('#retry-button')!;

const showStart = (): void => {
  startPanel.classList.remove('is-hidden');
  resultPanel.classList.add('is-hidden');
  startButton.focus();
};

const begin = (): void => {
  startPanel.classList.add('is-hidden');
  resultPanel.classList.add('is-hidden');
  statusElement.textContent = 'Раунд идёт. Лови зелёные купюры!';
  roundEvents.emit('start', undefined);
};

roundEvents.on('ready', () => {
  startButton.disabled = false;
  showStart();
});
startButton.addEventListener('click', begin);
retryButton.addEventListener('click', begin);
roundEvents.on('tick', (state) => {
  scoreElement.textContent = String(state.score);
  timeElement.textContent = String(remainingSeconds(state));
});
roundEvents.on('score', (state) => {
  scoreElement.textContent = String(state.score);
  statusElement.textContent = 'Есть! Купюра добавила очко.';
});
roundEvents.on('finished', (state) => {
  scoreElement.textContent = String(state.score);
  timeElement.textContent = '0';
  resultScoreElement.textContent = String(state.score);
  resultPanel.classList.remove('is-hidden');
  statusElement.textContent = 'Раунд завершён. Попробуешь улучшить результат?';
  retryButton.focus();
});

createGame();
