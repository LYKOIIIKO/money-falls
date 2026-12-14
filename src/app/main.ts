import './styles.css';
import { createGame } from './game';
import { roundEvents } from '../features/round/roundEvents';
import { remainingSeconds } from '../features/round/roundState';
import { createGuestRecordClient, type GuestRecord } from '../features/record/guestRecord';

const scoreElement = document.querySelector<HTMLElement>('#score')!;
const timeElement = document.querySelector<HTMLElement>('#time')!;
const resultScoreElement = document.querySelector<HTMLElement>('#result-score')!;
const recordElement = document.querySelector<HTMLElement>('#record')!;
const resultRecordElement = document.querySelector<HTMLElement>('#result-record')!;
const recordStatusElement = document.querySelector<HTMLElement>('#record-status')!;
const statusElement = document.querySelector<HTMLElement>('#status')!;
const startPanel = document.querySelector<HTMLElement>('#start-panel')!;
const resultPanel = document.querySelector<HTMLElement>('#result-panel')!;
const startButton = document.querySelector<HTMLButtonElement>('#start-button')!;
const retryButton = document.querySelector<HTMLButtonElement>('#retry-button')!;
const retryRecordButton = document.querySelector<HTMLButtonElement>('#retry-record-button')!;
const recordClient = createGuestRecordClient();
let personalRecord = 0;
let pendingScore: number | undefined;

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

const showRecord = (record: number): void => {
  personalRecord = record;
  recordElement.textContent = String(record);
  resultRecordElement.textContent = String(record);
};

const saveCompletedScore = async (score: number): Promise<void> => {
  pendingScore = score;
  retryRecordButton.classList.add('is-hidden');
  recordStatusElement.textContent = 'Сохраняю результат…';
  try {
    const saved = await recordClient.saveScore(score);
    showRecord(saved.record);
    pendingScore = undefined;
    recordStatusElement.textContent = 'Рекорд подтверждён сервером.';
  } catch {
    recordStatusElement.textContent = 'Не удалось сохранить новый рекорд.';
    retryRecordButton.classList.remove('is-hidden');
  }
};

const retrySave = (): void => {
  if (pendingScore !== undefined) void saveCompletedScore(pendingScore);
};

roundEvents.on('ready', () => {
  startButton.disabled = false;
  showStart();
});
startButton.addEventListener('click', begin);
retryButton.addEventListener('click', begin);
retryRecordButton.addEventListener('click', retrySave);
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
  resultRecordElement.textContent = String(personalRecord);
  resultPanel.classList.remove('is-hidden');
  statusElement.textContent = 'Раунд завершён. Попробуешь улучшить результат?';
  retryButton.focus();
  void saveCompletedScore(state.score);
});

void recordClient.loadRecord().then((record: GuestRecord) => showRecord(record.record)).catch(() => {
  recordStatusElement.textContent = 'Рекорд пока недоступен.';
});

createGame();
