import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { formatSeconds } from '../utils/calculations';

interface TiltChartProps {
  data: { time: number; score: number }[];
  height?: number;
}

const CustomTooltip: React.FC<{ active?: boolean; payload?: { value: number }[]; label?: number }> = ({
  active, payload, label,
}) => {
  if (!active || !payload?.length) return null;
  const score = payload[0].value;
  const color = score >= 76 ? '#ff1744' : score >= 56 ? '#ff6b35' : score >= 31 ? '#ffd600' : '#00ff88';

  return (
    <div className="glass-card px-2 py-1.5 text-xs">
      <div className="label-tag text-[9px] text-gray-400">{formatSeconds(label ?? 0)}</div>
      <div className="font-display font-bold" style={{ color }}>{score}%</div>
    </div>
  );
};

export const TiltChart: React.FC<TiltChartProps> = ({ data, height = 120 }) => {
  if (data.length < 2) {
    return (
      <div className="flex items-center justify-center text-gray-500 text-sm" style={{ height }}>
        Collecting data...
      </div>
    );
  }

  // Color gradient based on score
  const getStrokeColor = (score: number) => {
    if (score >= 76) return '#ff1744';
    if (score >= 56) return '#ff6b35';
    if (score >= 31) return '#ffd600';
    return '#00ff88';
  };

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="time"
          tickFormatter={(v) => formatSeconds(v)}
          tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 9, fontFamily: 'Rajdhani' }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 9, fontFamily: 'Rajdhani' }}
          tickLine={false}
          axisLine={false}
          ticks={[0, 30, 55, 75, 100]}
        />
        <Tooltip content={<CustomTooltip />} />

        {/* Zone reference lines */}
        <ReferenceLine y={30} stroke="rgba(0,255,136,0.15)" strokeDasharray="4 4" />
        <ReferenceLine y={55} stroke="rgba(255,214,0,0.15)" strokeDasharray="4 4" />
        <ReferenceLine y={75} stroke="rgba(255,107,53,0.15)" strokeDasharray="4 4" />

        <Line
          type="monotone"
          dataKey="score"
          stroke="#00f5ff"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 3, fill: '#00f5ff', strokeWidth: 0 }}
          style={{ filter: 'drop-shadow(0 0 4px #00f5ff66)' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};
