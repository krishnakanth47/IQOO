import React, { useState, useEffect, useRef } from 'react';
import { useGameSignals } from '../hooks/useGameSignals';

interface QuickMathProps {
  isPaused: boolean;
  onGameOver: () => void;
}

export const QuickMath: React.FC<QuickMathProps> = ({ isPaused, onGameOver }) => {
  const { metrics, recordReactionTime, recordMistake, recordSuccess, dispatchEvent } = useGameSignals();
  const [question, setQuestion] = useState<{ text: string; options: number[]; answer: number } | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const questionStartTime = useRef(0);

  const generateQuestion = () => {
    // Difficulty scales with score
    const difficulty = Math.min(3, Math.floor(metrics.score / 50) + 1);
    
    let a = 0, b = 0, ans = 0, text = '';
    if (difficulty === 1) {
      a = Math.floor(Math.random() * 20) + 1;
      b = Math.floor(Math.random() * 20) + 1;
      ans = a + b;
      text = `${a} + ${b} = ?`;
    } else if (difficulty === 2) {
      a = Math.floor(Math.random() * 50) + 10;
      b = Math.floor(Math.random() * 30) + 1;
      ans = a - b;
      text = `${a} - ${b} = ?`;
    } else {
      a = Math.floor(Math.random() * 12) + 2;
      b = Math.floor(Math.random() * 12) + 2;
      ans = a * b;
      text = `${a} × ${b} = ?`;
    }

    const options = [ans];
    while (options.length < 4) {
      const opt = ans + (Math.floor(Math.random() * 20) - 10);
      if (!options.includes(opt) && opt > 0) options.push(opt);
    }
    
    setQuestion({
      text,
      answer: ans,
      options: options.sort(() => Math.random() - 0.5)
    });
    questionStartTime.current = Date.now();
  };

  useEffect(() => {
    if (!isPaused && question === null && timeLeft > 0) {
      dispatchEvent('GAME_STARTED');
      generateQuestion();
    }
  }, [isPaused, question, timeLeft, dispatchEvent]);

  useEffect(() => {
    if (isPaused || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          dispatchEvent('GAME_COMPLETED');
          onGameOver();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPaused, timeLeft, onGameOver, dispatchEvent]);

  const handleSelect = (val: number) => {
    if (isPaused || !question) return;
    
    const reactionTime = Date.now() - questionStartTime.current;
    
    if (val === question.answer) {
      recordReactionTime(reactionTime, true);
      recordSuccess(10);
      generateQuestion();
    } else {
      recordMistake('WRONG_ANSWER');
      // Penalize time
      setTimeLeft(prev => Math.max(0, prev - 3));
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#0a101f]">
      <div className="absolute top-6 w-full px-6 flex justify-between text-gray-400 font-gaming text-sm">
        <div>SCORE: <span className="text-white">{metrics.score}</span></div>
        <div className={timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-neon-cyan'}>
          0:{timeLeft.toString().padStart(2, '0')}
        </div>
      </div>

      <div className="text-center w-full max-w-sm">
        {question && (
          <div className="bg-[#141a2e] rounded-2xl p-8 mb-8 border border-[rgba(255,255,255,0.05)] shadow-lg">
            <h2 className="text-5xl font-display font-bold text-white tracking-wider">{question.text}</h2>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {question?.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleSelect(opt)}
              className="py-6 rounded-xl border border-neon-purple/30 bg-neon-purple/10 text-white font-display text-2xl font-bold transition-all hover:bg-neon-purple/20 active:bg-neon-purple/40 shadow-[0_0_15px_rgba(124,58,237,0.1)] hover:shadow-[0_0_20px_rgba(124,58,237,0.3)]"
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
      
      {isPaused && (
        <div className="absolute inset-0 bg-black/80 z-30" />
      )}
    </div>
  );
};
