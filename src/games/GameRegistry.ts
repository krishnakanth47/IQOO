import React from 'react';

export interface GameDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  difficulty: number; // 1-3
  primaryMetric: string;
  gameTypeKey: string; // matches GameType
}

export const GAME_REGISTRY: GameDefinition[] = [
  {
    id: 'reflex-rush',
    name: 'Reflex Rush',
    category: 'Reaction',
    description: 'Test your reaction speed under increasing pressure.',
    difficulty: 2,
    primaryMetric: 'Reaction Time',
    gameTypeKey: 'FPS',
  },
  {
    id: 'aim-strike',
    name: 'Aim Strike',
    category: 'Accuracy',
    description: 'Hit varying targets before they disappear.',
    difficulty: 2,
    primaryMetric: 'Accuracy',
    gameTypeKey: 'FPS',
  },
  {
    id: 'color-clash',
    name: 'Color Clash',
    category: 'Decision',
    description: 'Rapid cognitive decision making under pressure.',
    difficulty: 3,
    primaryMetric: 'Response Time',
    gameTypeKey: 'STRATEGY',
  },
  {
    id: 'memory-grid',
    name: 'Memory Grid',
    category: 'Memory',
    description: 'Memorize and reproduce complex sequences.',
    difficulty: 3,
    primaryMetric: 'Sequence Length',
    gameTypeKey: 'STRATEGY',
  },
  {
    id: 'quick-math',
    name: 'Quick Math',
    category: 'Focus',
    description: 'Dynamic arithmetic challenges against the clock.',
    difficulty: 2,
    primaryMetric: 'Accuracy',
    gameTypeKey: 'STRATEGY',
  },
  {
    id: 'dodge-zone',
    name: 'Dodge Zone',
    category: 'Reflex + Control',
    description: 'Navigate avoiding obstacles that speed up over time.',
    difficulty: 2,
    primaryMetric: 'Survival Time',
    gameTypeKey: 'RACING',
  },
];
