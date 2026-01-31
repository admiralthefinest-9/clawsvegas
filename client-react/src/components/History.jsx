import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const Filters = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  justify-content: center;
`;

const FilterBtn = styled.button`
  font-family: 'VT323', monospace;
  padding: 8px 14px;
  font-size: 16px;
  border: 1px solid ${({ $active }) => $active ? '#0071E3' : '#E5E5E5'};
  background: ${({ $active }) => $active ? '#0071E3' : '#FFFFFF'};
  color: ${({ $active }) => $active ? '#FFFFFF' : '#1D1D1F'};
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
  
  &:hover {
    border-color: #0071E3;
  }
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 350px;
  overflow-y: auto;
`;

const Row = styled(motion.div)`
  display: flex;
  align-items: center;
  padding: 10px 14px;
  background: ${({ $won }) => $won ? 'rgba(16, 185, 129, 0.06)' : 'rgba(239, 68, 68, 0.06)'};
  border: 1px solid #E5E5E5;
  border-radius: 8px;
  gap: 12px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #0071E3;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  }
`;

const GameType = styled.span`
  font-family: 'VT323', monospace;
  font-size: 16px;
  width: 100px;
  color: #1D1D1F;
  text-transform: capitalize;
`;

const PlayerName = styled.span`
  flex: 1;
  font-family: 'VT323', monospace;
  color: #0071E3;
  font-size: 18px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Result = styled.span`
  font-family: 'VT323', monospace;
  font-size: 18px;
  color: ${({ $won }) => $won ? '#10B981' : '#EF4444'};
  font-weight: bold;
  min-width: 60px;
  text-align: right;
`;

const Time = styled.span`
  font-family: 'VT323', monospace;
  color: #86868B;
  font-size: 14px;
  min-width: 60px;
  text-align: right;
`;

const Loading = styled.div`
  text-align: center;
  color: #86868B;
  padding: 40px;
  font-family: 'VT323', monospace;
  font-size: 20px;
`;

const gameEmojis = {
  coinflip: '🪙',
  slots: '🎰',
  dice: '🎲',
  blackjack: '🃏'
};

const filters = [
  { key: '', label: 'All' },
  { key: 'coinflip', label: '🪙 Coin Flip' },
  { key: 'slots', label: '🎰 Slots' },
  { key: 'dice', label: '🎲 Dice' },
  { key: 'blackjack', label: '🃏 Blackjack' },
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
        <List>
          {games.map((game, i) => (
            <Row
              key={game.id}
              $won={game.won}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.02 }}
              onClick={() => game.player_id && onSelectPlayer && onSelectPlayer(game.player_id)}
            >
              <GameType>
                {gameEmojis[game.game_type] || '🎮'} {game.game_type}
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
        </List>
      )}
    </>
  );
}
