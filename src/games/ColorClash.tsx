import React, { useState, useEffect, useRef } from 'react';
import { useGameSignals } from '../hooks/useGameSignals';

interface ColorClashProps {
  isPaused: boolean;
  onGameOver: () => void;
}

const COLORS = [
  { name: 'RED', hex: '#ff1744' },
  { name: 'BLUE', hex: '#00f5ff' },
  { name: 'GREEN', hex: '#00ff88' },
  { name: 'YELLOW', hex: '#ffd600' },
  { name: 'PURPLE', hex: '#7c3aed' },
];

export const ColorClash: React.FC<ColorClashProps> = ({ isPaused, onGameOver }) => {
  const { metrics, recordReactionTime, recordMistake, recordSuccess, dispatchEvent } = useGameSignals();
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState<{ wordText: string; wordColor: string; correctHex: string } | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const MAX_ROUNDS = 20;
  const questionStartTime = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const generateRound = () => {
    if (round >= MAX_ROUNDS) {
      dispatchEvent('GAME_COMPLETED');
      onGameOver();
      return;
    }

    const textObj = COLORS[Math.floor(Math.random() * COLORS.length)];
    let colorObj = COLORS[Math.floor(Math.random() * COLORS.length)];
    
    // Higher chance of mismatch to increase difficulty
    if (Math.random() > 0.3) {
      const others = COLORS.filter(c => c.name !== textObj.name);
      colorObj = others[Math.floor(Math.random() * others.length)];
    }

    setQuestion({
      wordText: textObj.name,
      wordColor: colorObj.hex,
      correctHex: textObj.hex, // Always select the color of the text meaning
    });

    // Generate options
    const shuffledColors = [...COLORS].sort(() => Math.random() - 0.5);
    setOptions(shuffledColors.slice(0, 4).map(c => c.hex));

    questionStartTime.current = Date.now();
    setRound(r => r + 1);

    // Dynamic timeout
    const timeLimit = Math.max(1200, 3000 - round * 100);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      recordMistake('SLOW_RESPONSE');
      generateRound();
    }, timeLimit);
  };

  useEffect(() => {
    if (!isPaused && round === 0) {
      dispatchEvent('GAME_STARTED');
      generateRound();
    }
    if (isPaused) {
      clearTimeout(timeoutRef.current);
    } else if (round > 0 && question) {
      // Resume timer
      const timeLimit = Math.max(1200, 3000 - round * 100);
      timeoutRef.current = setTimeout(() => {
        recordMistake('SLOW_RESPONSE');
        generateRound();
      }, timeLimit);
    }
    return () => clearTimeout(timeoutRef.current);
  }, [isPaused, round, dispatchEvent]);

  const handleSelect = (hex: string) => {
    if (isPaused || !question) return;
    clearTimeout(timeoutRef.current);

    const reactionTime = Date.now() - questionStartTime.current;
    
    if (hex === question.correctHex) {
      recordReactionTime(reactionTime, true);
      recordSuccess(20);
    } else {
      recordMistake('WRONG_ANSWER');
    }

    generateRound();
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#020206]">
      <div className="absolute top-6 w-full px-6 flex justify-between text-gray-500 font-gaming text-xs">
        <div>ROUND {round}/{MAX_ROUNDS}</div>
        <div>SCORE {metrics.score}</div>
      </div>

      <div className="text-center max-w-sm w-full">
        <p className="text-gray-400 text-sm mb-6">Select the color that matches the WORD, not the ink.</p>
        
        {question && (
          <div 
            className="text-6xl font-black mb-12 font-display uppercase tracking-widest drop-shadow-lg"
            style={{ color: question.wordColor }}
          >
            {question.wordText}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {options.map((hex, i) => (
            <button
              key={i}
              onClick={() => handleSelect(hex)}
              className="h-24 rounded-xl shadow-lg border-2 border-[rgba(255,255,255,0.1)] transition-transform hover:scale-105 active:scale-95"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
      
      {isPaused && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-30" />
      )}
    </div>
  );
};
