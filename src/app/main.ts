import '@game/app/styles.css';
import { createGame } from '@game/app/game';
import { getGameAudio } from '@game/shared/lib/audio/audio';
import { remainingSeconds, roundEvents } from '@game/features/round';
import { createGuestRecordClient, type GuestRecord } from '@game/features/record';

const scoreElement = document.querySelector<HTMLElement>('#score')!;
const timeElement = document.querySelector<HTMLElement>('#time')!;
const resultScoreElement = document.querySelector<HTMLElement>('#result-score')!;
const recordElement = document.querySelector<HTMLElement>('#record')!;
const resultRecordElement = document.querySelector<HTMLElement>('#result-record')!;
const recordStatusElement = document.querySelector<HTMLElement>('#record-status')!;
const statusElement = document.querySelector<HTMLElement>('#status')!;
const startPanel = document.querySelector<HTMLElement>('#start-panel')!;
const pausePanel = document.querySelector<HTMLElement>('#pause-panel')!;
const resultPanel = document.querySelector<HTMLElement>('#result-panel')!;
const startButton = document.querySelector<HTMLButtonElement>('#start-button')!;
const continueButton = document.querySelector<HTMLButtonElement>('#continue-button')!;
const retryButton = document.querySelector<HTMLButtonElement>('#retry-button')!;
const musicVolumeElement = document.querySelector<HTMLInputElement>('#music-volume')!;
const musicMuteElement = document.querySelector<HTMLInputElement>('#music-mute')!;
const audio = getGameAudio();

musicVolumeElement.value = String(audio.getMusicVolume());
const retryRecordButton = document.querySelector<HTMLButtonElement>('#retry-record-button')!;
const recordClient = createGuestRecordClient();
let personalRecord = 0;
let pendingScore: number | undefined;
let recordMutationVersion = 0;
let saveInFlight: Promise<void> | undefined;
let higherScoreQueued = false;

type PanelName = 'start' | 'pause' | 'result' | 'none';

const setPanel = (panel: PanelName): void => {
  startPanel.classList.toggle('is-hidden', panel !== 'start');
  pausePanel.classList.toggle('is-hidden', panel !== 'pause');
  resultPanel.classList.toggle('is-hidden', panel !== 'result');
};

const updateRetryRecordButton = (): void => {
  retryRecordButton.classList.toggle('is-hidden', pendingScore === undefined || pendingScore <= personalRecord);
};

const showStart = (): void => {
  setPanel('start');
  startButton.focus();
};

const begin = (): void => {
  setPanel('none');
  statusElement.textContent = 'Раунд идёт. Собирай купюры!';
  audio.startMusic();
  roundEvents.emit('start', undefined);
};

const continueRound = (): void => {
  setPanel('none');
  statusElement.textContent = 'Раунд продолжается. Собирай купюры!';
  roundEvents.emit('resume', undefined);
};

const showRecord = (record: number): void => {
  personalRecord = record;
  recordElement.textContent = String(record);
  resultRecordElement.textContent = String(record);
};

const drainPendingRecord = (): Promise<void> => {
  if (saveInFlight) return saveInFlight;
  saveInFlight = (async () => {
    while (pendingScore !== undefined && pendingScore > personalRecord) {
      const scoreToSave = pendingScore;
      retryRecordButton.classList.add('is-hidden');
      recordStatusElement.textContent = 'Сохраняю результат…';
      try {
        const saved = await recordClient.saveScore(scoreToSave);
        if (saved.record < scoreToSave) throw new Error('Сервер вернул старый рекорд');
        showRecord(saved.record);
        if (pendingScore !== undefined && pendingScore <= personalRecord) pendingScore = undefined;
        recordStatusElement.textContent = 'Рекорд подтверждён сервером.';
      } catch {
        recordStatusElement.textContent = 'Не удалось сохранить новый рекорд.';
        updateRetryRecordButton();
        return;
      }
    }
    updateRetryRecordButton();
  })().finally(() => {
    const shouldContinue = higherScoreQueued;
    higherScoreQueued = false;
    saveInFlight = undefined;
    if (shouldContinue) void drainPendingRecord();
  });
  return saveInFlight;
};

const saveCompletedScore = (score: number): void => {
  if (pendingScore !== undefined && score <= pendingScore) {
    updateRetryRecordButton();
    return;
  }
  if (score <= personalRecord) return;
  pendingScore = score;
  recordMutationVersion += 1;
  if (saveInFlight) {
    higherScoreQueued = true;
    return;
  }
  void drainPendingRecord();
};

const retrySave = (): void => {
  if (pendingScore !== undefined && pendingScore > personalRecord) void drainPendingRecord();
};

roundEvents.on('ready', () => {
  startButton.disabled = false;
  showStart();
});
startButton.addEventListener('click', begin);
continueButton.addEventListener('click', continueRound);
retryButton.addEventListener('click', begin);
musicVolumeElement.addEventListener('input', () => audio.setMusicVolume(Number(musicVolumeElement.value)));
musicMuteElement.addEventListener('change', () => audio.setMusicMuted(musicMuteElement.checked));
retryRecordButton.addEventListener('click', retrySave);
roundEvents.on('tick', (state) => {
  scoreElement.textContent = String(state.score);
  timeElement.textContent = String(remainingSeconds(state));
});
roundEvents.on('score', (state) => {
  scoreElement.textContent = String(state.score);
  statusElement.textContent = 'Есть! Счёт обновлён.';
});
roundEvents.on('paused', () => {
  setPanel('pause');
  statusElement.textContent = 'Раунд на паузе. Состояние сохранено.';
  if (document.visibilityState === 'visible') continueButton.focus();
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

const initialRecordVersion = recordMutationVersion;
void recordClient.loadRecord().then((record: GuestRecord) => {
  if (recordMutationVersion === initialRecordVersion) showRecord(record.record);
}).catch(() => {
  recordStatusElement.textContent = 'Рекорд пока недоступен.';
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') roundEvents.emit('pause', undefined);
});

createGame();
