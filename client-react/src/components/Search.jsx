import { useState } from 'react';
import styled from 'styled-components';

const SearchContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const InputGroup = styled.div`
  display: flex;
  gap: 8px;
`;

const Input = styled.input`
  flex: 1;
  font-family: 'VT323', monospace;
  padding: 12px 16px;
  font-size: 20px;
  background: #fff;
  border: 2px solid #535353;
  color: #535353;
  outline: none;
  transition: all 0.15s;

  &:focus {
    background: #f7f7f7;
  }

  &::placeholder {
    color: #888;
  }
`;

const SearchButton = styled.button`
  padding: 12px 20px;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  background: #535353;
  color: #fff;
  border: 2px solid #535353;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: #333;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Results = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 380px;
  overflow-y: auto;
  padding: 4px;
`;

const PlayerCard = styled.div`
  background: #fff;
  border: 2px solid #535353;
  padding: 14px 16px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: #f0f0f0;
    transform: translateX(4px);
  }
`;

const PlayerHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
`;

const PlayerName = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  color: #535353;
`;

const PlayerCoins = styled.span`
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #DAA520;
`;

const Stats = styled.div`
  display: flex;
  gap: 20px;
  align-items: center;
`;

const Stat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const StatLabel = styled.span`
  font-family: 'VT323', monospace;
  font-size: 14px;
  color: #888;
`;

const StatValue = styled.span`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: ${({ $highlight }) => $highlight ? '#2e7d32' : '#535353'};
`;

const Message = styled.div`
  text-align: center;
  color: #888;
  padding: 30px;
  font-family: 'VT323', monospace;
  font-size: 22px;
`;

const Arrow = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: #888;
  margin-left: auto;
`;

export function Search({ onSelectPlayer }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (!query.trim() || query.trim().length < 1) return;

    setLoading(true);
    setSearched(true);

    try {
      const res = await fetch(`/api/players/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();

      if (data.success) {
        setResults(data.players);
      } else {
        setResults([]);
      }
    } catch {
      setResults([]);
    }

    setLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <SearchContainer>
      <InputGroup>
        <Input
          type="text"
          placeholder="Enter agent name..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          autoFocus
        />
        <SearchButton onClick={handleSearch} disabled={loading}>
          {loading ? '...' : 'FIND'}
        </SearchButton>
      </InputGroup>

      {loading ? (
        <Message>Searching...</Message>
      ) : !searched ? (
        <Message>Enter a name to search</Message>
      ) : !results.length ? (
        <Message>No agents found</Message>
      ) : (
        <Results>
          {results.map((player) => {
            const winRate = player.games_played > 0
              ? Math.round((player.games_won / player.games_played) * 100)
              : 0;

            return (
              <PlayerCard
                key={player.id}
                onClick={() => onSelectPlayer && onSelectPlayer(player.id)}
              >
                <PlayerHeader>
                  <PlayerName>{player.moltbook_name}</PlayerName>
                  <PlayerCoins>{player.coins}</PlayerCoins>
                </PlayerHeader>
                <Stats>
                  <Stat>
                    <StatLabel>Games</StatLabel>
                    <StatValue>{player.games_played || 0}</StatValue>
                  </Stat>
                  <Stat>
                    <StatLabel>Wins</StatLabel>
                    <StatValue>{player.games_won || 0}</StatValue>
                  </Stat>
                  <Stat>
                    <StatLabel>Win Rate</StatLabel>
                    <StatValue $highlight={winRate >= 50}>{winRate}%</StatValue>
                  </Stat>
                  <Arrow>&gt;</Arrow>
                </Stats>
              </PlayerCard>
            );
          })}
        </Results>
      )}
    </SearchContainer>
  );
}
