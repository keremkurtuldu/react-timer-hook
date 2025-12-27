import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Props for the useTimer hook
 */
interface UseTimerProps {
  /**
   * Initial time in seconds for the countdown timer
   * @example 60 // 1 minute
   * @example 300 // 5 minutes
   */
  initialTime: number;

  /**
   * Optional callback function that fires when the timer reaches zero
   * @example () => console.log('Timer finished!')
   */
  onTimeOver?: () => void;

  /**
   * Optional callback function that fires on each timer tick
   * @param timeLeft - The remaining time in seconds
   * @example (timeLeft) => console.log(`${timeLeft} seconds remaining`)
   */
  onTick?: (timeLeft: number) => void;

  /**
   * Whether the timer should start automatically on mount
   * @default false
   */
  autoStart?: boolean;

  /**
   * Time interval in seconds for each countdown step
   * @default 1
   * @example 0.1 // Tick every 100ms
   * @example 2 // Tick every 2 seconds
   */
  step?: number;
}

/**
 * Return value of the useTimer hook
 */
interface UseTimerReturn {
  /**
   * Current remaining time in seconds
   */
  timeLeft: number;

  /**
   * Whether the timer is currently running
   */
  isRunning: boolean;

  /**
   * Progress percentage (0-100) based on initialTime
   * Useful for progress bars
   * @example 75 // 75% of time remaining
   */
  progress: number;

  /**
   * Start or resume the timer
   * Does nothing if timeLeft is already 0
   */
  startTimer: () => void;

  /**
   * Pause the timer without resetting
   */
  stopTimer: () => void;

  /**
   * Stop the timer and reset to initialTime
   */
  resetTimer: () => void;

  /**
   * Adjust the current timer by adding or subtracting time
   * The timer will never go below 0
   * @param amount - Time in seconds to add (positive) or subtract (negative)
   * @example adjustTime(30) // Add 30 seconds (bonus time)
   * @example adjustTime(-10) // Subtract 10 seconds (time penalty)
   * @example adjustTime(-999) // Will safely set to 0 if exceeds timeLeft
   */
  adjustTime: (amount: number) => void;

  /**
   * Set the timer to a specific time
   * @param time - Time in seconds to set
   * @example setTime(120) // Set to 2 minutes
   */
  setTime: (time: number) => void;
}

/**
 * A flexible, high-performance React countdown timer hook
 *
 * Features:
 * - Optimized performance using refs to prevent unnecessary re-renders
 * - Flexible time steps (can tick at any interval)
 * - Auto-start capability
 * - Progress tracking for UI elements
 * - Time adjustment (bonus/penalty system)
 * - TypeScript support with full type safety
 *
 * @example
 * ```tsx
 * // Basic usage - 60 second countdown
 * const { timeLeft, isRunning, startTimer, stopTimer } = useTimer({
 *   initialTime: 60,
 *   onTimeOver: () => alert('Time is up!')
 * });
 *
 * return (
 *   <div>
 *     <p>{timeLeft} seconds left</p>
 *     <button onClick={startTimer} disabled={isRunning}>Start</button>
 *     <button onClick={stopTimer} disabled={!isRunning}>Stop</button>
 *   </div>
 * );
 * ```
 *
 * @example
 * ```tsx
 * // Advanced usage - Pomodoro timer with progress bar
 * const { timeLeft, progress, startTimer, resetTimer } = useTimer({
 *   initialTime: 1500, // 25 minutes
 *   autoStart: true,
 *   onTick: (time) => {
 *     if (time === 60) {
 *       playSound('warning.mp3'); // Warn at 1 minute left
 *     }
 *   },
 *   onTimeOver: () => {
 *     playSound('complete.mp3');
 *     showNotification('Pomodoro completed!');
 *   }
 * });
 *
 * return (
 *   <div>
 *     <ProgressBar value={progress} />
 *     <p>{Math.floor(timeLeft / 60)}:{timeLeft % 60}</p>
 *     <button onClick={resetTimer}>Reset</button>
 *   </div>
 * );
 * ```
 *
 * @example
 * ```tsx
 * // Game timer with bonus time and penalties
 * const { timeLeft, adjustTime, startTimer } = useTimer({
 *   initialTime: 30,
 *   step: 0.1, // Update every 100ms for smooth animation
 *   onTimeOver: () => gameOver()
 * });
 *
 * const onPowerUpCollected = () => {
 *   adjustTime(5); // Add 5 seconds bonus
 *   playSound('powerup.mp3');
 * };
 *
 * const onMistake = () => {
 *   adjustTime(-3); // Subtract 3 seconds as penalty
 *   playSound('penalty.mp3');
 * };
 * ```
 *
 * @param props - Configuration options for the timer
 * @returns Timer state and control functions
 *
 * @see {@link https://github.com/yourusername/use-timer GitHub Repository}
 */
export default function useTimer({
  initialTime,
  onTimeOver,
  onTick,
  autoStart = false,
  step = 1,
}: UseTimerProps): UseTimerReturn {
  // Lazy initialization + negative value protection
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, initialTime));
  const [isRunning, setIsRunning] = useState(autoStart);

  // Use refs to prevent unnecessary interval recreations when callbacks change
  const timeLeftRef = useRef(timeLeft);
  const onTimeOverRef = useRef(onTimeOver);
  const onTickRef = useRef(onTick);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Keep refs synchronized with latest values
  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    onTimeOverRef.current = onTimeOver;
  }, [onTimeOver]);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  // Main timer logic
  useEffect(() => {
    // Clear any existing interval when timer stops
    if (!isRunning) {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Start new interval
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - step);

        // Trigger onTick callback if provided
        if (onTickRef.current) {
          onTickRef.current(next);
        }

        // Handle timer completion
        if (next <= 0) {
          setIsRunning(false);

          // Clear interval immediately to prevent extra ticks
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }

          // Trigger completion callback
          if (onTimeOverRef.current) {
            onTimeOverRef.current();
          }
        }

        return next;
      });
    }, step * 1000);

    // Cleanup function
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, step]);

  /**
   * Start the timer if time remains
   */
  const startTimer = useCallback(() => {
    if (timeLeftRef.current > 0) {
      setIsRunning(true);
    }
  }, []);

  /**
   * Pause the timer
   */
  const stopTimer = useCallback(() => {
    setIsRunning(false);
  }, []);

  /**
   * Reset timer to initial time and stop
   */
  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setTimeLeft(Math.max(0, initialTime));
  }, [initialTime]);

  /**
   * Adjust timer by adding or subtracting time
   * Safely handles values that would make the timer negative
   */
  const adjustTime = useCallback((amount: number) => {
    setTimeLeft((prev) => Math.max(0, prev + amount));
  }, []);

  /**
   * Set timer to a specific time value
   */
  const setTime = useCallback((time: number) => {
    setTimeLeft(Math.max(0, time));
  }, []);

  // Calculate progress percentage
  const progress = initialTime > 0 ? (timeLeft / initialTime) * 100 : 0;

  return {
    timeLeft,
    isRunning,
    progress,
    startTimer,
    stopTimer,
    resetTimer,
    adjustTime,
    setTime,
  };
}
