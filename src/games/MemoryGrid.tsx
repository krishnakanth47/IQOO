import React, { useState, useEffect, useRef } from 'react';
import { useGameSignals } from '../hooks/useGameSignals';

interface MemoryGridProps {
  isPaused: boolean;
  onGameOver: () => void;
}

export const MemoryGrid: React.FC<MemoryGridProps> = ({ isPaused, onGameOver }) => {
  const { metrics, recordReactionTime, recordMistake, recordSuccess, dispatchEvent } = useGameSignals();
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerInput, setPlayerInput] = useState<number[]>([]);
  const [isShowingSequence, setIsShowingSequence] = useState(false);
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [round, setRound] = useState(1);
  const MAX_FAILS = 3;

  const startRound = (len: number) => {
    setIsShowingSequence(true);
    setPlayerInput([]);
    const newSeq = Array.from({ length: len }, () => Math.floor(Math.random() * 9));
    setSequence(newSeq);

    let step = 0;
    const interval = setInterval(() => {
      if (step >= newSeq.length) {
        clearInterval(interval);
        setActiveCell(null);
        setIsShowingSequence(false);
      } else {
        setActiveCell(newSeq[step]);
        setTimeout(() => setActiveCell(null), 400); // blank gap
        step++;
      }
    }, 800);
  };

  useEffect(() => {
    if (!isPaused && round === 1 && sequence.length === 0) {
      dispatchEvent('GAME_STARTED');
      startRound(3); // Start with 3
    }
  }, [isPaused, round, sequence, dispatchEvent]);

  const handleCellClick = (idx: number) => {
    if (isPaused || isShowingSequence) return;
    
    setActiveCell(idx);
    setTimeout(() => setActiveCell(null), 200);

    const newInput = [...playerInput, idx];
    setPlayerInput(newInput);

    const isCorrectSoFar = newInput.every((val, i) => val === sequence[i]);
    
    if (!isCorrectSoFar) {
      recordMistake('WRONG_ANSWER');
      setFailedAttempts(f => {
        const nf = f + 1;
        if (nf >= MAX_FAILS) {
          dispatchEvent('GAME_COMPLETED');
          onGameOver();
        } else {
          setTimeout(() => startRound(sequence.length), 1000); // retry same length
        }
        return nf;
      });
    } else if (newInput.length === sequence.length) {
      recordSuccess(sequence.length * 10);
      setRound(r => r + 1);
      setTimeout(() => startRound(sequence.length + 1), 1000);
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#0a0a1f] p-4">
      <div className="mb-8 text-center">
        <div className="flex gap-2 justify-center mb-4">
          {Array.from({ length: MAX_FAILS }).map((_, i) => (
            <div key={i} className={`w-3 h-3 rounded-full ${i < failedAttempts ? 'bg-red-500' : 'bg-gray-700'}`} />
          ))}
        </div>
        <h2 className="text-white font-display text-xl mb-1">SEQUENCE: {sequence.length}</h2>
        <p className="text-gray-400 text-xs font-gaming">
          {isShowingSequence ? 'MEMORIZE THE PATTERN' : 'REPEAT THE PATTERN'}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <button
            key={i}
            onClick={() => handleCellClick(i)}
            disabled={isShowingSequence || isPaused}
            className={`w-20 h-20 rounded-xl transition-all duration-200 shadow-inner 
              ${activeCell === i ? 'bg-neon-cyan shadow-[0_0_20px_#00f5ff] scale-95' : 'bg-[#141432] hover:bg-[#1a1a40]'}`}
          />
        ))}
      </div>
      
      {isPaused && (
        <div className="absolute inset-0 bg-black/80 z-30" />
      )}
    </div>
  );
};
