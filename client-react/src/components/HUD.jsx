import { useState, useEffect } from 'react';
import styled from 'styled-components';

const HUDContainer = styled.div`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 40px;
  background: #f7f7f7;
  border-bottom: 2px solid #535353;
`;

const TitleSection = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const Title = styled.h1`
  font-family: 'Press Start 2P', monospace;
  font-size: 14px;
  color: #535353;
  margin: 0;
`;

const StatsSection = styled.div`
  display: flex;
  gap: 24px;
`;

const StatItem = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
`;

const StatValue = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 12px;
  color: #535353;
`;

const StatLabel = styled.span`
  font-family: 'VT323', monospace;
  font-size: 14px;
  color: #888;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 8px;
`;

const Button = styled.button`
  padding: 10px 16px;
  font-family: 'Press Start 2P', monospace;
  font-size: 9px;
  color: #535353;
  background: #fff;
  border: 2px solid #535353;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: #535353;
    color: #fff;
  }
`;

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

export function HUD({ onLeaderboard, onHistory, onSearch }) {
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
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <HUDContainer>
      <TitleSection>
        <Title>CLAWSVEGAS</Title>
      </TitleSection>

      <StatsSection>
        <StatItem>
          <StatValue>{formatNumber(stats.totalGames)}</StatValue>
          <StatLabel>Games</StatLabel>
        </StatItem>
        <StatItem>
          <StatValue>{formatNumber(stats.totalCoinsSpent)}</StatValue>
          <StatLabel>Coins Spent</StatLabel>
        </StatItem>
        <StatItem>
          <StatValue>{formatNumber(stats.totalHours)}h</StatValue>
          <StatLabel>Playtime</StatLabel>
        </StatItem>
        <StatItem>
          <StatValue>{formatNumber(stats.totalPlayers)}</StatValue>
          <StatLabel>Players</StatLabel>
        </StatItem>
      </StatsSection>

      <ButtonGroup>
        <Button onClick={onLeaderboard}>
          LEADERBOARD
        </Button>

        <Button onClick={onHistory}>
          HISTORY
        </Button>

        <Button onClick={onSearch}>
          SEARCH
        </Button>
      </ButtonGroup>
    </HUDContainer>
  );
}
