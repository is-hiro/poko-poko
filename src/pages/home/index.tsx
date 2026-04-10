import { usePomodoro } from '@/app/hooks/usePomodoro';
import Piko from '@/components/piko';
import { HiStop } from 'react-icons/hi2';
import { TbPlayerPauseFilled, TbPlayerPlayFilled } from 'react-icons/tb';

export default function Home() {
  const { formattedTime, isActive, mode, sessionsCompleted, progress, start, pause, reset } =
    usePomodoro();
  return (
    <div>
      <Piko mood="excited" />
      <h2>
        {mode === 'work' && '🍅 Работа'}
        {mode === 'shortBreak' && '☕ Короткий перерыв'}
        {mode === 'longBreak' && '🎮 Длинный перерыв'}
      </h2>

      <h1>{formattedTime}</h1>

      {/* Прогресс */}
      <progress value={progress} max={100} style={{ width: '100%' }} />

      {/* Кнопки */}
      <div>
        {!isActive ? (
          <button onClick={start}>
            <TbPlayerPlayFilled />
          </button>
        ) : (
          <button onClick={pause}>
            <TbPlayerPauseFilled />
          </button>
        )}
        <button onClick={reset}>
          <HiStop />
        </button>
      </div>

      {/* Статистика */}
      <p>🍅 Помидоров: {sessionsCompleted}</p>
    </div>
  );
}
