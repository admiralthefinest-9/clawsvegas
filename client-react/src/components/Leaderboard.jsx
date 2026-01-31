import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 400px;
  overflow-y: auto;
`;

const Row = styled(motion.div)`
  display: flex;
  align-items: center;
  padding: 12px 14px;
  background: ${({ $isTop3 }) => $isTop3 ? 'rgba(255, 215, 0, 0.08)' : '#FFFFFF'};
  border: 1px solid ${({ $isTop3 }) => $isTop3 ? '#FFD700' : '#E5E5E5'};
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #0071E3;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }
`;

const Rank = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  width: 60px;
  color: ${({ $rank }) => 
    $rank === 1 ? '#FFD700' :
    $rank === 2 ? '#A0A0A0' :
    $rank === 3 ? '#CD7F32' :
    '#86868B'};
`;

const Medal = styled.span`
  font-size: 16px;
  margin-right: 6px;
`;

const Name = styled.span`
  flex: 1;
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #0071E3;
`;

const Stats = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
`;

const Stat = styled.span`
  font-family: 'VT323', monospace;
  font-size: 16px;
  color: #86868B;
`;

const Coins = styled.span`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #FFD700;
`;

const ClickHint = styled.span`
  font-family: 'VT323', monospace;
  font-size: 14px;
  color: #86868B;
  margin-left: 12px;
`;

const Loading = styled.div`
  text-align: center;
  color: #86868B;
  padding: 40px;
  font-family: 'VT323', monospace;
  font-size: 20px;
`;

export function Leaderboard({ onSelectPlayer }) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetch('/api/leaderboard?limit=20')
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setPlayers(data.leaderboard);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);
  
  if (loading) {
    return <Loading>Loading...</Loading>;
  }
  
  if (!players.length) {
    return <Loading>No players yet!</Loading>;
  }
  
  const getMedal = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
  };
  
  return (
    <List>
      {players.map((player, i) => {
        const winRate = player.games_played > 0 
          ? Math.round((player.games_won / player.games_played) * 100) 
          : 0;
        
        return (
          <Row
            key={player.id}
            $isTop3={player.rank <= 3}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => onSelectPlayer && onSelectPlayer(player.id)}
          >
            <Rank $rank={player.rank}>
              {getMedal(player.rank) && <Medal>{getMedal(player.rank)}</Medal>}
              #{player.rank}
            </Rank>
            <Name>{player.moltbook_name}</Name>
            <Stats>
              <Stat>{player.games_played || 0} games</Stat>
              <Stat>{winRate}% win</Stat>
            </Stats>
            <Coins>{player.coins} 🪙</Coins>
            <ClickHint>→</ClickHint>
          </Row>
        );
      })}
    </List>
  );
}
