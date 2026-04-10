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
        {mode === 'work' && '🍅'}
        {mode === 'shortBreak' && '☕'}
        {mode === 'longBreak' && '🎮'}
      </h2>

      <h1>{formattedTime}</h1>

      <progress value={progress} max={100} style={{ width: '100%' }} />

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

      <p>🍅: {sessionsCompleted}</p>
    </div>
  );
}
