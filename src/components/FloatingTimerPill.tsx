import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play, Square, Timer, Hourglass, Check } from 'lucide-react';
import { useTimer } from '../context/TimerContext';

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export default function FloatingTimerPill() {
  const { timer, setTimer, pauseTimer, startTimer, stopTimer } = useTimer();
  const [showInput, setShowInput] = useState(false);
  const [minsInput, setMinsInput] = useState('25');
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (timer.mode === 'countdown' && timer.elapsed >= timer.countdownFrom && timer.countdownFrom > 0) {
      setFlash(true);
      setTimeout(() => setFlash(false), 1000);
    }
  }, [timer.elapsed, timer.countdownFrom, timer.mode]);

  if (!timer.taskId) return null;

  const displaySeconds = timer.mode === 'countdown'
    ? Math.max(0, timer.countdownFrom - timer.elapsed)
    : timer.elapsed;

  const handleModeToggle = () => {
    if (timer.mode === 'stopwatch') {
      setTimer(prev => ({ ...prev, mode: 'countdown', elapsed: 0 }));
      setShowInput(true);
    } else {
      setTimer(prev => ({ ...prev, mode: 'stopwatch', elapsed: 0 }));
    }
  };

  const handleSetTime = () => {
    const parsed = parseInt(minsInput, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setTimer(prev => ({ ...prev, countdownFrom: parsed * 60, elapsed: 0 }));
    }
    setShowInput(false);
  };

  const content = (
    <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-6 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full shadow-xl transition-colors duration-300 ${flash ? 'bg-[#F19A5C] text-white' : 'bg-[#006D5B] text-white'
      } ${timer.isRunning && !flash ? 'ring-2 ring-[#52C1A3] ring-offset-1' : ''}`}>

      {/* Priority color dot */}
      <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${timer.priorityColor}`} />

      {/* Task title */}
      <div className="text-sm font-bold max-w-[120px] truncate">
        {timer.taskTitle}
      </div>

      <div className="w-px h-4 bg-white/20 mx-1" />

      {/* Timer display or input */}
      {showInput ? (
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={minsInput}
            onChange={e => setMinsInput(e.target.value)}
            className="w-10 bg-white/20 rounded px-1 py-0.5 text-xs text-center outline-none"
            autoFocus
          />
          <button onClick={handleSetTime} className="hover:text-stone-300">
            <Check size={14} />
          </button>
        </div>
      ) : (
        <div className="text-sm font-mono font-bold w-[45px]">
          {formatTime(displaySeconds)}
        </div>
      )}

      {/* Mode toggle */}
      <button onClick={handleModeToggle} className="hover:text-stone-300 transition-colors" title={timer.mode === 'stopwatch' ? 'Switch to Countdown' : 'Switch to Stopwatch'}>
        {timer.mode === 'stopwatch' ? <Timer size={16} /> : <Hourglass size={16} />}
      </button>

      {/* Pause / Resume */}
      <button
        onClick={() => timer.isRunning ? pauseTimer() : startTimer(timer.taskId!, timer.taskTitle, timer.priorityColor)}
        className="hover:text-stone-300 transition-colors"
      >
        {timer.isRunning ? <Pause size={16} className="fill-current" /> : <Play size={16} className="fill-current" />}
      </button>

      {/* Stop */}
      <button onClick={stopTimer} className="hover:text-stone-300 transition-colors">
        <Square size={16} className="fill-current" />
      </button>
    </div>
  );

  return createPortal(content, document.body);
}
