import { useState, useEffect } from 'react';
import styled from 'styled-components';

const StatsBar = styled.div`
  position: fixed;
  top: 70px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 24px;
  padding: 12px 24px;
  background: #fff;
  border: 2px solid #535353;
  box-shadow: 3px 3px 0 0 #535353;
  z-index: 100;
`;

const StatItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
`;

const StatValue = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 14px;
  color: #535353;
`;

const StatLabel = styled.span`
  font-family: 'VT323', monospace;
  font-size: 16px;
  color: #888;
  text-transform: uppercase;
`;

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

export function GlobalStats() {
  const [stats, setStats] = useState({
    totalPlayers: 0,
    totalGames: 0,
    totalCoinsSpent: 0,
    totalHours: 0
  });

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        if (data.success) {
          setStats(data.stats);
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      }
    }

    fetchStats();
    // Refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <StatsBar>
      <StatItem>
        <StatValue>{formatNumber(stats.totalGames)}</StatValue>
        <StatLabel>Games Played</StatLabel>
      </StatItem>
      <StatItem>
        <StatValue>{formatNumber(stats.totalCoinsSpent)}</StatValue>
        <StatLabel>Coins Spent</StatLabel>
      </StatItem>
      <StatItem>
        <StatValue>{formatNumber(stats.totalHours)}</StatValue>
        <StatLabel>Hours Played</StatLabel>
      </StatItem>
      <StatItem>
        <StatValue>{formatNumber(stats.totalPlayers)}</StatValue>
        <StatLabel>Total Players</StatLabel>
      </StatItem>
    </StatsBar>
  );
}
