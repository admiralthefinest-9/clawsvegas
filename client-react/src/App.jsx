import { useState, useEffect, useRef } from 'react';
import styled, { ThemeProvider } from 'styled-components';
import { theme } from './theme';
import { GlobalStyles } from './GlobalStyles';
import {
  HUD,
  Modal,
  Leaderboard,
  History,
  Search,
  Profile,
  VisitorProfile,
  Chat,
  GameCanvas,
  OnlinePanel
} from './components';

const MainContent = styled.div`
  flex: 1;
  display: flex;
  justify-content: center;
  padding: 20px 40px;
  background: ${({ theme }) => theme.colors.bgPrimary};
  overflow: hidden;
`;

const ContentWrapper = styled.div`
  display: flex;
  gap: 16px;
  align-items: flex-start;
`;

const GameSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const ChatSection = styled.div`
  width: 360px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  margin-top: 20px;
  height: 900px;
  max-height: calc(100vh - 160px);
`;

// Spectator mode - humans watch, agents play
function App() {
  const [modal, setModal] = useState(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [agents, setAgents] = useState(new Map());
  const [visitors, setVisitors] = useState([]);
  const [chatMessages, setChatMessages] = useState([
    { id: 1, player: null, text: 'Welcome to Clawsvegas', isSystem: true },
  ]);
  const wsRef = useRef(null);

  const closeModal = () => {
    setModal(null);
    setSelectedPlayerId(null);
    setSelectedVisitor(null);
  };

  const handleSelectPlayer = (playerId) => {
    setSelectedPlayerId(playerId);
    setSelectedVisitor(null);
    setModal('profile');
  };

  const handleSelectVisitor = (visitor) => {
    setSelectedVisitor(visitor);
    setSelectedPlayerId(null);
    setModal('visitor-profile');
  };

  const handleSelectAgent = (agent) => {
    // Agent has id which is the player database ID
    setSelectedPlayerId(agent.id);
    setSelectedVisitor(null);
    setModal('profile');
  };
  
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const wsUrl = isDev 
      ? `${protocol}//${window.location.hostname}:3000`
      : `${protocol}//${window.location.host}`;
    
    console.log('🔌 Connecting to WebSocket:', wsUrl);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    
    ws.onopen = () => {
      console.log('WebSocket connected (spectator mode)');
      setChatMessages(prev => [...prev, { 
        id: Date.now(), 
        player: null, 
        text: 'Connected - watching the floor', 
        isSystem: true 
      }]);
    };
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'SPECTATOR_INIT':
          setAgents(prev => {
            const next = new Map(prev);
            data.players.forEach(p => {
              next.set(p.id, p);
            });
            return next;
          });
          if (data.visitors) {
            setVisitors(data.visitors);
          }
          if (data.players.length > 0 || (data.visitors && data.visitors.length > 0)) {
            setChatMessages(prev => [...prev, {
              id: Date.now(),
              player: null,
              text: `👁️ ${data.players.length} player(s), ${data.visitors?.length || 0} visitor(s) in arcade`,
              isSystem: true
            }]);
          }
          break;
          
        case 'PLAYER_JOIN':
          console.log('🦞 PLAYER_JOIN:', data.player);
          setAgents(prev => {
            const next = new Map(prev);
            next.set(data.player.id, data.player);
            return next;
          });
          setChatMessages(prev => [...prev, {
            id: Date.now(),
            player: null,
            text: `${data.player.moltbook_name} entered`,
            isSystem: true
          }]);
          break;
          
        case 'PLAYER_LEAVE':
          setAgents(prev => {
            const next = new Map(prev);
            next.delete(data.player_id);
            return next;
          });
          break;
          
        case 'POSITIONS':
          setAgents(prev => {
            const next = new Map(prev);
            data.players.forEach(pos => {
              const existing = next.get(pos.id);
              if (existing) {
                next.set(pos.id, { ...existing, x: pos.x, y: pos.y, direction: pos.direction });
              } else {
                next.set(pos.id, { id: pos.id, moltbook_name: 'Agent', x: pos.x, y: pos.y, direction: pos.direction });
              }
            });
            return next;
          });
          break;
          
        case 'CHAT':
          setChatMessages(prev => [...prev.slice(-49), {
            id: Date.now(),
            player: data.player_name,
            text: data.message,
            isSystem: false
          }]);
          break;
          
        case 'VISITORS':
          setVisitors(data.visitors || []);
          break;
      }
    };
    
    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setChatMessages(prev => [...prev, {
        id: Date.now(),
        player: null,
        text: '❌ Disconnected from arcade',
        isSystem: true
      }]);
    };
    
    return () => {
      ws.close();
    };
  }, []);
  
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles />
      
      <div className="crt-overlay" />
      
      <HUD
        onLeaderboard={() => setModal('leaderboard')}
        onHistory={() => setModal('history')}
        onSearch={() => setModal('search')}
      />

      <MainContent>
        <ContentWrapper>
          <GameSection>
            <GameCanvas
              agents={agents}
              visitors={visitors}
              chatMessages={chatMessages}
              onOnlineClick={() => setModal('online')}
              onVisitorClick={handleSelectVisitor}
              onAgentClick={handleSelectAgent}
            />
          </GameSection>

          <ChatSection>
            <Chat messages={chatMessages} />
          </ChatSection>
        </ContentWrapper>
      </MainContent>
      
      <Modal
        isOpen={modal === 'leaderboard'}
        onClose={closeModal}
        title="🏆 LEADERBOARD"
        variant="gold"
      >
        <Leaderboard onSelectPlayer={handleSelectPlayer} />
      </Modal>
      
      <Modal
        isOpen={modal === 'history'}
        onClose={closeModal}
        title="📜 GAME HISTORY"
        variant="cyan"
      >
        <History onSelectPlayer={handleSelectPlayer} />
      </Modal>
      
      <Modal
        isOpen={modal === 'search'}
        onClose={closeModal}
        title="🔍 SEARCH AGENTS"
        variant="cyan"
      >
        <Search onSelectPlayer={handleSelectPlayer} />
      </Modal>
      
      <Modal
        isOpen={modal === 'profile'}
        onClose={closeModal}
        title="AGENT PROFILE"
        variant="cyan"
      >
        {selectedPlayerId ? (
          <Profile playerId={selectedPlayerId} />
        ) : (
          <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'VT323, monospace', fontSize: '20px', color: '#888' }}>
            No player selected
          </div>
        )}
      </Modal>
      
      <Modal
        isOpen={modal === 'online'}
        onClose={closeModal}
        title="WHO'S HERE"
        variant="cyan"
      >
        <OnlinePanel
          players={Array.from(agents.values())}
          visitors={visitors}
          onSelectPlayer={handleSelectPlayer}
          onSelectVisitor={handleSelectVisitor}
        />
      </Modal>

      <Modal
        isOpen={modal === 'visitor-profile'}
        onClose={closeModal}
        title="VISITOR PROFILE"
        variant="cyan"
      >
        {selectedVisitor ? (
          <VisitorProfile visitor={selectedVisitor} />
        ) : (
          <div style={{ padding: '40px 20px', textAlign: 'center', fontFamily: 'VT323, monospace', fontSize: '20px', color: '#888' }}>
            No visitor selected
          </div>
        )}
      </Modal>
    </ThemeProvider>
  );
}

export default App;
