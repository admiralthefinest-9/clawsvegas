import { useState, useEffect } from 'react';
import styled from 'styled-components';

const Filters = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

const FilterBtn = styled.button`
  font-family: 'Press Start 2P', monospace;
  padding: 10px 14px;
  font-size: 8px;
  border: 2px solid #535353;
  background: ${({ $active }) => $active ? '#535353' : '#fff'};
  color: ${({ $active }) => $active ? '#fff' : '#535353'};
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: ${({ $active }) => $active ? '#535353' : '#f0f0f0'};
  }
`;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 380px;
  overflow-y: auto;
  padding: 4px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  padding: 10px 14px;
  background: ${({ $won }) => $won ? '#e8f5e9' : '#ffebee'};
  border: 2px solid #535353;
  gap: 12px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    transform: translateX(4px);
  }
`;

const GameType = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 8px;
  width: 80px;
  color: #535353;
  text-transform: uppercase;
`;

const GameIcon = styled.span`
  font-size: 16px;
  margin-right: 6px;
`;

const PlayerName = styled.span`
  flex: 1;
  font-family: 'VT323', monospace;
  color: #535353;
  font-size: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Result = styled.span`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: ${({ $won }) => $won ? '#2e7d32' : '#c62828'};
  font-weight: bold;
  min-width: 70px;
  text-align: right;
`;

const Time = styled.span`
  font-family: 'VT323', monospace;
  color: #888;
  font-size: 16px;
  min-width: 60px;
  text-align: right;
`;

const Loading = styled.div`
  text-align: center;
  color: #888;
  padding: 40px;
  font-family: 'VT323', monospace;
  font-size: 24px;
`;

const gameEmojis = {
  coinflip: '🪙',
  slots: '🎰',
  dice: '🎲',
  blackjack: '🃏'
};

const filters = [
  { key: '', label: 'ALL' },
  { key: 'coinflip', label: 'COIN' },
  { key: 'slots', label: 'SLOTS' },
  { key: 'dice', label: 'DICE' },
  { key: 'blackjack', label: 'CARDS' },
];

export function History({ onSelectPlayer }) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    setLoading(true);
    const url = filter ? `/api/games/recent?type=${filter}` : '/api/games/recent';
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setGames(data.games);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [filter]);

  return (
    <>
      <Filters>
        {filters.map(f => (
          <FilterBtn
            key={f.key}
            $active={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </FilterBtn>
        ))}
      </Filters>

      {loading ? (
        <Loading>Loading...</Loading>
      ) : !games.length ? (
        <Loading>No games played yet!</Loading>
      ) : (
        <Container>
          {games.map((game) => (
            <Row
              key={game.id}
              $won={game.won}
              onClick={() => game.player_id && onSelectPlayer && onSelectPlayer(game.player_id)}
            >
              <GameType>
                <GameIcon>{gameEmojis[game.game_type] || '🎮'}</GameIcon>
                {game.game_type}
              </GameType>
              <PlayerName>{game.player_name || 'Unknown'}</PlayerName>
              <Result $won={game.won}>
                {game.won ? `+${game.payout - game.bet_amount}` : `-${game.bet_amount}`}
              </Result>
              <Time>
                {new Date(game.played_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Time>
            </Row>
          ))}
        </Container>
      )}
    </>
  );
}
