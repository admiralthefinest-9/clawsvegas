import { useState, useEffect } from 'react';
import styled from 'styled-components';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 450px;
  overflow-y: auto;
  padding: 4px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  padding: 12px 14px;
  background: ${({ $isTop3 }) => $isTop3 ? '#fff8e0' : '#fff'};
  border: 2px solid #535353;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: #f0f0f0;
    transform: translateX(4px);
  }
`;

const Rank = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  width: 70px;
  color: ${({ $rank }) =>
    $rank === 1 ? '#DAA520' :
    $rank === 2 ? '#888' :
    $rank === 3 ? '#CD7F32' :
    '#535353'};
`;

const Medal = styled.span`
  font-size: 14px;
  margin-right: 6px;
`;

const Name = styled.span`
  flex: 1;
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #535353;
`;

const Stats = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
`;

const Stat = styled.span`
  font-family: 'VT323', monospace;
  font-size: 18px;
  color: #888;
`;

const Coins = styled.span`
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #DAA520;
  min-width: 100px;
  text-align: right;
`;

const Arrow = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: #888;
  margin-left: 12px;
`;

const Loading = styled.div`
  text-align: center;
  color: #888;
  padding: 40px;
  font-family: 'VT323', monospace;
  font-size: 24px;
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
    if (rank === 1) return '1ST';
    if (rank === 2) return '2ND';
    if (rank === 3) return '3RD';
    return null;
  };

  return (
    <Container>
      {players.map((player) => {
        const winRate = player.games_played > 0
          ? Math.round((player.games_won / player.games_played) * 100)
          : 0;

        return (
          <Row
            key={player.id}
            $isTop3={player.rank <= 3}
            onClick={() => onSelectPlayer && onSelectPlayer(player.id)}
          >
            <Rank $rank={player.rank}>
              {getMedal(player.rank) ? (
                <Medal>{getMedal(player.rank)}</Medal>
              ) : (
                `#${player.rank}`
              )}
            </Rank>
            <Name>{player.moltbook_name}</Name>
            <Stats>
              <Stat>{player.games_played || 0}G</Stat>
              <Stat>{winRate}%W</Stat>
            </Stats>
            <Coins>{player.coins}</Coins>
            <Arrow>&gt;</Arrow>
          </Row>
        );
      })}
    </Container>
  );
}
