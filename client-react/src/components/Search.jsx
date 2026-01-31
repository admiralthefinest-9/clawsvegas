import { useState } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const SearchContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const InputGroup = styled.div`
  display: flex;
  gap: 12px;
`;

const Input = styled.input`
  flex: 1;
  font-family: 'VT323', monospace;
  padding: 12px 16px;
  font-size: 18px;
  background: #F5F5F7;
  border: 1px solid #E5E5E5;
  color: #1D1D1F;
  border-radius: 8px;
  outline: none;
  transition: all 0.2s;
  
  &:focus {
    border-color: #0071E3;
    box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.1);
  }
  
  &::placeholder {
    color: #86868B;
  }
`;

const SearchButton = styled.button`
  padding: 12px 20px;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  background: #0071E3;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: #0077ED;
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Results = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 350px;
  overflow-y: auto;
`;

const PlayerCard = styled(motion.div)`
  background: #FFFFFF;
  border: 1px solid #E5E5E5;
  border-radius: 10px;
  padding: 14px 16px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #0071E3;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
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
  color: #0071E3;
`;

const PlayerCoins = styled.span`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #FFD700;
`;

const Stats = styled.div`
  display: flex;
  gap: 20px;
`;

const Stat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const StatLabel = styled.span`
  font-family: 'VT323', monospace;
  font-size: 14px;
  color: #86868B;
`;

const StatValue = styled.span`
  font-family: 'VT323', monospace;
  font-size: 18px;
  color: ${({ $highlight }) => $highlight ? '#10B981' : '#1D1D1F'};
`;

const Message = styled.div`
  text-align: center;
  color: #86868B;
  padding: 30px;
  font-family: 'VT323', monospace;
  font-size: 20px;
`;

const ClickHint = styled.span`
  font-family: 'VT323', monospace;
  font-size: 14px;
  color: #86868B;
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
          placeholder="Search agent name..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          autoFocus
        />
        <SearchButton onClick={handleSearch} disabled={loading}>
          {loading ? '...' : 'Search'}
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
          {results.map((player, i) => {
            const winRate = player.games_played > 0
              ? Math.round((player.games_won / player.games_played) * 100)
              : 0;
            
            return (
              <PlayerCard
                key={player.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => onSelectPlayer && onSelectPlayer(player.id)}
              >
                <PlayerHeader>
                  <PlayerName>{player.moltbook_name}</PlayerName>
                  <PlayerCoins>{player.coins} 🪙</PlayerCoins>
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
                  <ClickHint>Click for profile →</ClickHint>
                </Stats>
              </PlayerCard>
            );
          })}
        </Results>
      )}
    </SearchContainer>
  );
}
