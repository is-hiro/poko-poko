// hooks/usePomodoro.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSound } from 'react-sounds';

// ============================================
// Типы и интерфейсы
// ============================================

export type PomodoroMode = 'work' | 'shortBreak' | 'longBreak';

export interface PomodoroConfig {
  work: number;
  shortBreak: number;
  longBreak: number;
  sessionsUntilLongBreak: number;
}

export interface PomodoroHistoryItem {
  timestamp: number;
  fromMode: PomodoroMode;
  toMode: PomodoroMode;
  sessionsCompleted: number;
}

export interface PomodoroCompleteData {
  mode: 'work' | 'break';
  sessionsCompleted?: number;
  nextMode: PomodoroMode;
}

export interface UsePomodoroOptions {
  onTick?: (timeLeft: number, mode: PomodoroMode) => void;
  onComplete?: (data: PomodoroCompleteData) => void;
  onModeChange?: (newMode: PomodoroMode, oldMode: PomodoroMode) => void;
  soundEnabled?: boolean;
  autoStartBreaks?: boolean;
  autoStartPomodoros?: boolean;
}

export interface UsePomodoroReturn {
  // Состояния
  mode: PomodoroMode;
  timeLeft: number;
  formattedTime: string;
  isActive: boolean;
  sessionsCompleted: number;
  totalTimeSpent: number;
  history: PomodoroHistoryItem[];
  progress: number;

  // Методы управления
  start: () => void;
  pause: () => void;
  reset: () => void;
  skip: () => void;
  setWorkMode: () => void;
  setShortBreakMode: () => void;
  setLongBreakMode: () => void;

  // Конфиг
  config: PomodoroConfig;
}

// ============================================
// Конфиг по умолчанию
// ============================================

const DEFAULT_CONFIG: PomodoroConfig = {
  work: 0.5 * 60, // 25 минут в секундах - 25 * 60
  shortBreak: 5 * 60, // 5 минут - 5 * 60
  longBreak: 15 * 60, // 15 минут - 15 * 60
  sessionsUntilLongBreak: 4, // после 4х помодоро длинный перерыв
};

// ============================================
// Хук
// ============================================

export const usePomodoro = (options: UsePomodoroOptions = {}): UsePomodoroReturn => {
  const {
    onTick,
    onComplete,
    onModeChange,
    soundEnabled = true,
    autoStartBreaks = true,
    autoStartPomodoros = false,
  } = options;

  // Состояния
  const [mode, setMode] = useState<PomodoroMode>('work');
  const [timeLeft, setTimeLeft] = useState<number>(DEFAULT_CONFIG.work);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [sessionsCompleted, setSessionsCompleted] = useState<number>(0);
  const [totalTimeSpent, setTotalTimeSpent] = useState<number>(0);
  const [history, setHistory] = useState<PomodoroHistoryItem[]>([]);

  // Sounds
  const { play: TickPlay } = useSound('ui/copy');
  const { play: FinishNotificationPlay } = useSound('notification/success');
  const { play: PopSoundStartPlay } = useSound('ui/pop_open');
  const { play: PopSoundStopPlay } = useSound('ui/pop_close');

  // Refs
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // ============================================
  // Получить время для режима
  // ============================================
  const getModeTime = useCallback((modeType: PomodoroMode): number => {
    switch (modeType) {
      case 'work':
        return DEFAULT_CONFIG.work;
      case 'shortBreak':
        return DEFAULT_CONFIG.shortBreak;
      case 'longBreak':
        return DEFAULT_CONFIG.longBreak;
      default:
        return DEFAULT_CONFIG.work;
    }
  }, []);

  // ============================================
  // Сменить режим
  // ============================================
  const changeMode = useCallback(
    (newMode: PomodoroMode, options?: { silent?: boolean; saveToHistory?: boolean }) => {
      const { silent = false, saveToHistory = true } = options || {};

      setMode(newMode);
      setTimeLeft(getModeTime(newMode));
      setIsActive(
        (autoStartBreaks && newMode !== 'work') || (autoStartPomodoros && newMode === 'work')
      );

      if (saveToHistory && mode !== newMode) {
        setHistory((prev) => [
          ...prev,
          {
            timestamp: Date.now(),
            fromMode: mode,
            toMode: newMode,
            sessionsCompleted,
          },
        ]);
      }

      onModeChange?.(newMode, mode);
    },
    [
      mode,
      sessionsCompleted,
      getModeTime,
      autoStartBreaks,
      autoStartPomodoros,
      soundEnabled,
      onModeChange,
    ]
  );

  // ============================================
  // Завершение сессии
  // ============================================
  const handleSessionComplete = useCallback(() => {
    setIsActive(false);

    FinishNotificationPlay();

    // Логика для разных режимов
    if (mode === 'work') {
      const newSessionsCount = sessionsCompleted + 1;
      setSessionsCompleted(newSessionsCount);

      // Определяем следующий перерыв
      const isLongBreak = newSessionsCount % DEFAULT_CONFIG.sessionsUntilLongBreak === 0;
      const nextMode: PomodoroMode = isLongBreak ? 'longBreak' : 'shortBreak';

      changeMode(nextMode, { silent: false });

      onComplete?.({
        mode: 'work',
        sessionsCompleted: newSessionsCount,
        nextMode,
      });
    } else {
      // Завершился перерыв -> начинаем работу
      changeMode('work', { silent: false });

      onComplete?.({
        mode: 'break',
        nextMode: 'work',
      });
    }
  }, [mode, sessionsCompleted, soundEnabled, changeMode, onComplete]);

  // ============================================
  // Тик таймера (отдельный эффект)
  // ============================================
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          const newTime = prev - 1;
          onTick?.(newTime, mode);
          return newTime;
        });

        setTotalTimeSpent((prev) => prev + 1);
        TickPlay({ volume: 0.05 });
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      handleSessionComplete();
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isActive, timeLeft, mode, soundEnabled, onTick, handleSessionComplete]);

  // ============================================
  // Управление таймером
  // ============================================
  const start = useCallback((): void => {
    PopSoundStartPlay({ volume: 0.2 });
    setIsActive(true);
  }, []);

  const pause = useCallback((): void => {
    PopSoundStopPlay({ volume: 0.2 });
    setIsActive(false);
  }, []);

  const reset = useCallback((): void => {
    setIsActive(false);
    setTimeLeft(getModeTime(mode));
  }, [mode, getModeTime]);

  const skip = useCallback((): void => {
    setIsActive(false);
    handleSessionComplete();
  }, [handleSessionComplete]);

  // ============================================
  // Ручная смена режима
  // ============================================
  const setWorkMode = useCallback((): void => changeMode('work'), [changeMode]);
  const setShortBreakMode = useCallback((): void => changeMode('shortBreak'), [changeMode]);
  const setLongBreakMode = useCallback((): void => changeMode('longBreak'), [changeMode]);

  // ============================================
  // Progress (0-100)
  // ============================================
  const progress = ((getModeTime(mode) - timeLeft) / getModeTime(mode)) * 100;

  // ============================================
  // Форматирование времени MM:SS
  // ============================================
  const formattedTime = `${Math.floor(timeLeft / 60)
    .toString()
    .padStart(2, '0')}:${(timeLeft % 60).toString().padStart(2, '0')}`;

  // ============================================
  // Возврат
  // ============================================
  return {
    // Состояния
    mode,
    timeLeft,
    formattedTime,
    isActive,
    sessionsCompleted,
    totalTimeSpent,
    history,
    progress,

    // Методы управления
    start,
    pause,
    reset,
    skip,
    setWorkMode,
    setShortBreakMode,
    setLongBreakMode,

    // Конфиг
    config: DEFAULT_CONFIG,
  };
};
