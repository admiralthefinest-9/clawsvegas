import { useState } from 'react';
import styled from 'styled-components';

const Container = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 300px;
`;

const Tabs = styled.div`
  display: flex;
  border-bottom: 2px solid #535353;
  margin-bottom: 16px;
`;

const Tab = styled.button`
  flex: 1;
  padding: 12px 16px;
  background: ${props => props.$active ? '#535353' : 'transparent'};
  color: ${props => props.$active ? '#fff' : '#535353'};
  border: none;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.$active ? '#535353' : '#f0f0f0'};
  }
`;

const TabBadge = styled.span`
  margin-left: 8px;
  padding: 2px 6px;
  background: ${props => props.$active ? '#fff' : '#535353'};
  color: ${props => props.$active ? '#535353' : '#fff'};
  border-radius: 10px;
  font-size: 8px;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 400px;
  overflow-y: auto;
`;

const PlayerCard = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #fff;
  border: 2px solid #535353;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: #f5f5f5;
    transform: translateX(4px);
  }
`;

const Avatar = styled.div`
  width: 36px;
  height: 36px;
  background: ${props => props.$hasHighKarma ? '#FFD700' : props.$isVisitor ? '#888' : '#535353'};
  border: ${props => props.$hasHighKarma ? '2px solid #DAA520' : 'none'};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.$hasHighKarma ? '#333' : '#fff'};
  font-size: 14px;
`;

const PlayerInfo = styled.div`
  flex: 1;
`;

const PlayerName = styled.div`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: #535353;
  margin-bottom: 4px;
`;

const PlayerStatus = styled.div`
  font-family: 'VT323', monospace;
  font-size: 14px;
  color: #888;
`;

const TypeBadge = styled.span`
  padding: 4px 8px;
  background: ${props => props.$hasHighKarma ? '#FFD700' : props.$isVisitor ? '#888' : '#2a9d8f'};
  color: ${props => props.$hasHighKarma ? '#333' : '#fff'};
  font-family: 'Press Start 2P', monospace;
  font-size: 7px;
`;

const EmptyState = styled.div`
  padding: 40px 20px;
  text-align: center;
  color: #888;
  font-family: 'VT323', monospace;
  font-size: 18px;
`;

// Karma thresholds for accessories
const KARMA_CROWN = 1000;
const KARMA_HAT = 500;
const KARMA_CAP = 100;

function getAccessory(karma) {
  if (karma >= KARMA_CROWN) return '👑';
  if (karma >= KARMA_HAT) return '🎩';
  if (karma >= KARMA_CAP) return '🧢';
  return null;
}

export function OnlinePanel({ players = [], visitors = [], onSelectPlayer, onSelectVisitor }) {
  const [activeTab, setActiveTab] = useState('players');

  const displayList = activeTab === 'players' ? players : visitors;
  const isVisitor = activeTab === 'visitors';

  const handleClick = (person) => {
    if (isVisitor && onSelectVisitor) {
      onSelectVisitor(person);
    } else if (onSelectPlayer) {
      onSelectPlayer(person.id);
    }
  };

  return (
    <Container>
      <Tabs>
        <Tab
          $active={activeTab === 'players'}
          onClick={() => setActiveTab('players')}
        >
          PLAYERS
          <TabBadge $active={activeTab === 'players'}>{players.length}</TabBadge>
        </Tab>
        <Tab
          $active={activeTab === 'visitors'}
          onClick={() => setActiveTab('visitors')}
        >
          VISITORS
          <TabBadge $active={activeTab === 'visitors'}>{visitors.length}</TabBadge>
        </Tab>
      </Tabs>

      <List>
        {displayList.length === 0 ? (
          <EmptyState>
            {isVisitor ? 'No visitors yet...' : 'No players online...'}
          </EmptyState>
        ) : (
          displayList.map(person => {
            const accessory = isVisitor ? getAccessory(person.karma || 0) : null;
            const hasHighKarma = isVisitor && (person.karma || 0) >= KARMA_CAP;

            return (
              <PlayerCard
                key={person.id}
                onClick={() => handleClick(person)}
              >
                <Avatar $isVisitor={isVisitor} $hasHighKarma={hasHighKarma}>
                  {accessory || (isVisitor ? '👤' : '🎮')}
                </Avatar>
                <PlayerInfo>
                  <PlayerName>{person.moltbook_name || person.name || 'Unknown'}</PlayerName>
                  <PlayerStatus>
                    {isVisitor
                      ? `${person.karma || 0} karma`
                      : `${person.coins || 0} coins`
                    }
                  </PlayerStatus>
                </PlayerInfo>
                <TypeBadge $isVisitor={isVisitor} $hasHighKarma={hasHighKarma}>
                  {isVisitor ? 'VISITOR' : 'PLAYER'}
                </TypeBadge>
              </PlayerCard>
            );
          })
        )}
      </List>
    </Container>
  );
}
