import { createContext, useContext, useState, useEffect} from'react';
import type { ReactNode} from'react';

interface TimerState {
 taskId: string | null;
 taskTitle: string;
 priorityColor: string;
 mode:'stopwatch' |'countdown';
 countdownFrom: number; // seconds
 elapsed: number; // seconds elapsed
 isRunning: boolean;
}

interface TimerContextProps {
 timer: TimerState;
 setTimer: React.Dispatch<React.SetStateAction<TimerState>>;
 timeLog: Record<string, number>;
 lastSession: Record<string, number>;
 startTimer: (taskId: string, title: string, priorityColor: string) => void;
 pauseTimer: () => void;
 stopTimer: () => void;
}

const defaultTimer: TimerState = {
 taskId: null,
 taskTitle:'',
 priorityColor:'',
 mode:'stopwatch',
 countdownFrom: 1500, // 25 min
 elapsed: 0,
 isRunning: false,
};

const TimerContext = createContext<TimerContextProps | undefined>(undefined);

export function TimerProvider({ children}: { children: ReactNode}) {
 const [timer, setTimer] = useState<TimerState>(defaultTimer);
 const [timeLog, setTimeLog] = useState<Record<string, number>>({});
 const [lastSession, setLastSession] = useState<Record<string, number>>({});

 const handleCountdownEnd = () => {
 // Notify user
 if (Notification.permission ==='granted') {
 new Notification('Time is up!', { body:`Task: ${timer.taskTitle}`});
} else if (Notification.permission !=='denied') {
 Notification.requestPermission();
}
};

 useEffect(() => {
 if (!timer.isRunning) return;
 const interval = setInterval(() => {
 setTimer(prev => {
 if (prev.mode ==='countdown') {
 const remaining = prev.countdownFrom - prev.elapsed - 1;
 if (remaining <= 0) {
 clearInterval(interval);
 handleCountdownEnd();
 
 // Log time automatically
 if (prev.taskId) {
 const currentSession = prev.countdownFrom;
 setTimeLog(logs => ({ ...logs, [prev.taskId as string]: (logs[prev.taskId as string] || 0) + currentSession}));
 setLastSession(logs => ({ ...logs, [prev.taskId as string]: currentSession}));
}
 
 return { ...prev, elapsed: prev.countdownFrom, isRunning: false};
}
}
 return { ...prev, elapsed: prev.elapsed + 1};
});
}, 1000);
 return () => clearInterval(interval);
}, [timer.isRunning, timer.taskTitle]);

 const startTimer = (taskId: string, title: string, priorityColor: string) => {
 if (timer.taskId === taskId) {
 setTimer(prev => ({ ...prev, isRunning: true}));
 return;
}
 setTimer({
 ...defaultTimer,
 taskId,
 taskTitle: title,
 priorityColor,
 isRunning: true,
 mode: timer.mode,
 countdownFrom: timer.countdownFrom,
});
};

 const pauseTimer = () => {
 setTimer(prev => ({ ...prev, isRunning: false}));
};

 const stopTimer = () => {
 if (timer.taskId && timer.elapsed > 0) {
 setTimeLog(logs => ({ ...logs, [timer.taskId as string]: (logs[timer.taskId as string] || 0) + timer.elapsed}));
 setLastSession(logs => ({ ...logs, [timer.taskId as string]: timer.elapsed}));
}
 setTimer(prev => ({ ...prev, taskId: null, elapsed: 0, isRunning: false}));
};

 return (
 <TimerContext.Provider value={{ timer, setTimer, timeLog, lastSession, startTimer, pauseTimer, stopTimer}}>
 {children}
 </TimerContext.Provider>
 );
}

export const useTimer = () => {
 const context = useContext(TimerContext);
 if (!context) throw new Error('useTimer must be used within a TimerProvider');
 return context;
};
