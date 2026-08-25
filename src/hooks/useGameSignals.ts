import { useState, useCallback, useEffect } from 'react';
import { useSessionStore } from '../store/sessionStore';
import { GameMetrics, GameEventType } from '../utils/types';

export function useGameSignals(initialMetrics?: Partial<GameMetrics>) {
  const [metrics, setMetrics] = useState<GameMetrics>({
    score: 0,
    accuracy: 100,
    mistakes: 0,
    averageReactionTime: 0,
    recentReactionTime: 0,
    streak: 0,
    difficulty: 1,
    positiveEvents: 0,
    negativeEvents: 0,
    ...initialMetrics,
  });

  const { addGameEvent, setGameMetrics } = useSessionStore();

  // Keep global store in sync for tilt engine consumption
  useEffect(() => {
    setGameMetrics(metrics);
  }, [metrics, setGameMetrics]);

  const updateMetric = useCallback((updater: Partial<GameMetrics> | ((prev: GameMetrics) => GameMetrics)) => {
    setMetrics(prev => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      return next;
    });
  }, []);

  const dispatchEvent = useCallback((type: GameEventType) => {
    addGameEvent(type);
    
    // Auto-update positive/negative counts
    if (['ROUGH_MATCH', 'BAD_PLAY', 'LOST_FIGHT', 'FRUSTRATED', 'MISTAKE', 'SLOW_RESPONSE', 'MISS', 'WRONG_ANSWER', 'COLLISION'].includes(type)) {
      updateMetric(prev => ({ ...prev, negativeEvents: prev.negativeEvents + 1 }));
    } else if (['GREAT_PLAY', 'WIN', 'GOOD_PERFORMANCE', 'COMBO'].includes(type)) {
      updateMetric(prev => ({ ...prev, positiveEvents: prev.positiveEvents + 1 }));
    }
  }, [addGameEvent, updateMetric]);

  const recordReactionTime = useCallback((timeMs: number, isHit: boolean) => {
    setMetrics(prev => {
      const totalHits = isHit ? prev.positiveEvents + 1 : prev.positiveEvents;
      const totalEvents = prev.positiveEvents + prev.negativeEvents + 1;
      
      const newAvg = prev.averageReactionTime === 0 
        ? timeMs 
        : ((prev.averageReactionTime * (totalEvents - 1)) + timeMs) / totalEvents;

      return {
        ...prev,
        recentReactionTime: timeMs,
        averageReactionTime: Math.round(newAvg),
        accuracy: Math.round((totalHits / totalEvents) * 100),
      };
    });
  }, []);

  const recordMistake = useCallback((event: GameEventType = 'MISTAKE') => {
    dispatchEvent(event);
    setMetrics(prev => ({
      ...prev,
      mistakes: prev.mistakes + 1,
      streak: 0,
      accuracy: Math.round((prev.positiveEvents / (prev.positiveEvents + prev.negativeEvents + 1)) * 100)
    }));
  }, [dispatchEvent]);

  const recordSuccess = useCallback((scoreIncrease: number = 10, event: GameEventType = 'GOOD_PERFORMANCE') => {
    dispatchEvent(event);
    setMetrics(prev => {
      const totalHits = prev.positiveEvents + 1;
      const totalEvents = prev.positiveEvents + prev.negativeEvents + 1;
      return {
        ...prev,
        score: prev.score + scoreIncrease,
        streak: prev.streak + 1,
        accuracy: Math.round((totalHits / totalEvents) * 100)
      };
    });
  }, [dispatchEvent]);

  return {
    metrics,
    updateMetric,
    dispatchEvent,
    recordReactionTime,
    recordMistake,
    recordSuccess,
  };
}
