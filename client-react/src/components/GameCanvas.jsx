import { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';

// ============ AGENT COLORS ============
const AGENT_COLORS = [
  '#E63946', // red
  '#2A9D8F', // teal
  '#E9C46A', // yellow
  '#F4A261', // orange
  '#9B5DE5', // purple
  '#00BBF9', // blue
  '#F15BB5', // pink
  '#00F5D4', // cyan
  '#8338EC', // violet
  '#06D6A0', // green
];

function getAgentColor(name) {
  if (!name) return '#535353';
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AGENT_COLORS[Math.abs(hash) % AGENT_COLORS.length];
}

// ============ LAYOUT CONFIG ============
const ARCADE_WIDTH = 1600;
const ARCADE_HEIGHT = 900;

const CABINET_WIDTH = 170;
const CABINET_HEIGHT = 195;

// Cabinet positions (two rows)
export const CABINET_POSITIONS = {
  // Row 1 - Games
  coinflip:   { x: 100,  y: 80 },
  slots:      { x: 320,  y: 80 },
  dice:       { x: 540,  y: 80 },
  blackjack:  { x: 760,  y: 80 },
  // Row 2 - Shops
  clothes:    { x: 100,  y: 360 },
  food:       { x: 320,  y: 360 },
  drinks:     { x: 540,  y: 360 },
  lounge:     { x: 760,  y: 360 },
  // Spawn
  center:     { x: ARCADE_WIDTH / 2, y: ARCADE_HEIGHT - 100 }
};

// ============ STYLED COMPONENTS ============

// Chrome Dino style - plain silver/white background
const ArcadeFloor = styled.div`
  position: relative;
  width: ${ARCADE_WIDTH}px;
  height: ${ARCADE_HEIGHT}px;
  background: #f7f7f7;
  border: 2px solid #535353;
  overflow: hidden;
  image-rendering: pixelated;
  box-shadow:
    4px 0 0 0 #535353,
    0 4px 0 0 #535353,
    4px 4px 0 0 #535353;
`;

// Pixel art cabinet - simple black outline style
const Cabinet = styled.div`
  position: absolute;
  width: ${CABINET_WIDTH}px;
  height: ${CABINET_HEIGHT}px;
  left: ${props => props.$x}px;
  top: ${props => props.$y}px;
  background: #fff;
  border: 2px solid #535353;
  display: flex;
  flex-direction: column;
  align-items: center;
  image-rendering: pixelated;
  
  /* Pixel shadow */
  box-shadow: 
    4px 0 0 0 #535353,
    0 4px 0 0 #535353,
    4px 4px 0 0 #535353;
`;

const CabinetScreen = styled.div`
  width: calc(100% - 20px);
  height: 95px;
  margin-top: 10px;
  background: ${props => props.$isShop ? '#e8e8e8' : '#d4d4d4'};
  border: 2px solid #535353;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 46px;
`;

const CabinetLabel = styled.div`
  margin-top: 10px;
  color: #535353;
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  letter-spacing: -1px;
`;

const CabinetType = styled.div`
  margin-top: 6px;
  padding: 4px 9px;
  background: ${props => props.$isShop ? '#535353' : '#888'};
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 8px;
`;

// Section labels
const SectionLabel = styled.div`
  position: absolute;
  left: ${props => props.$x}px;
  top: ${props => props.$y}px;
  color: #535353;
  font-family: 'Press Start 2P', monospace;
  font-size: 12px;
  letter-spacing: 1px;
`;

// Simple pixel agent
const Agent = styled.div`
  position: absolute;
  left: ${props => props.$x}px;
  top: ${props => props.$y}px;
  transform: translate(-50%, -50%);
  transition: left 0.5s linear, top 0.5s linear;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 10;
  cursor: pointer;

  &:hover {
    z-index: 20;
    transform: translate(-50%, -50%) scale(1.1);
  }
`;

// Pixel art agent body
const AgentBody = styled.div`
  width: 36px;
  height: 36px;
  background: ${props => props.$color || '#535353'};
  border: 2px solid ${props => props.$color || '#535353'};
  position: relative;
  image-rendering: pixelated;

  /* Simple face */
  &::before {
    content: '';
    position: absolute;
    top: 10px;
    left: 7px;
    width: 5px;
    height: 5px;
    background: #fff;
    box-shadow: 13px 0 0 #fff;
  }
`;

const AgentName = styled.div`
  margin-top: 4px;
  padding: 3px 6px;
  background: ${props => props.$color || '#535353'};
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 9px;
  white-space: nowrap;
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: translate(-50%, 5px); }
  to { opacity: 1; transform: translate(-50%, 0); }
`;

const SpeechBubble = styled.div`
  position: absolute;
  bottom: 50px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 16px;
  background: #fff;
  color: #535353;
  font-family: 'VT323', monospace;
  font-size: 18px;
  border: 2px solid #535353;
  max-width: 500px;
  min-width: 60px;
  text-align: center;
  animation: ${fadeIn} 0.2s ease-out;
  white-space: nowrap;
  z-index: 100;

  /* Pixel speech tail */
  &::after {
    content: '';
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 6px solid transparent;
    border-right: 6px solid transparent;
    border-top: 6px solid #535353;
  }
`;

const GameWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 20px;
`;

const OnlineCount = styled.div`
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  padding: 16px 32px;
  background: #fff;
  border: 3px solid #535353;
  color: #535353;
  font-family: 'Press Start 2P', monospace;
  font-size: 14px;
  box-shadow: 4px 4px 0 0 #535353;
  cursor: pointer;
  transition: all 0.2s;
  z-index: 50;

  &:hover {
    background: #535353;
    color: #fff;
  }
`;

// ============ CABINET DATA ============

const CABINETS = [
  { id: 'coinflip', emoji: '🪙', label: 'COIN', isShop: false },
  { id: 'slots', emoji: '🎰', label: 'SLOTS', isShop: false },
  { id: 'dice', emoji: '🎲', label: 'DICE', isShop: false },
  { id: 'blackjack', emoji: '🃏', label: 'CARDS', isShop: false },
  { id: 'clothes', emoji: '👕', label: 'CLOTHES', isShop: true },
  { id: 'food', emoji: '🍔', label: 'FOOD', isShop: true },
  { id: 'drinks', emoji: '🍺', label: 'DRINKS', isShop: true },
  { id: 'lounge', emoji: '💺', label: 'LOUNGE', isShop: true },
];

// Karma thresholds for accessories
const KARMA_CROWN = 1000;  // Crown for 1000+ karma
const KARMA_HAT = 500;     // Top hat for 500+ karma
const KARMA_CAP = 100;     // Cap for 100+ karma

// Get visitor accessory based on karma
function getVisitorAccessory(karma) {
  if (karma >= KARMA_CROWN) return { type: 'crown', emoji: '👑' };
  if (karma >= KARMA_HAT) return { type: 'tophat', emoji: '🎩' };
  if (karma >= KARMA_CAP) return { type: 'cap', emoji: '🧢' };
  return null;
}

// Visitor styled component (slightly different from agents)
const Visitor = styled.div`
  position: absolute;
  left: ${props => props.$x}px;
  top: ${props => props.$y}px;
  transform: translate(-50%, -50%);
  transition: left 2s ease-in-out, top 2s ease-in-out;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 5;
  opacity: ${props => props.$atCabinet ? 0.9 : 0.7};
  cursor: pointer;

  &:hover {
    opacity: 1;
    z-index: 15;
  }
`;

const VisitorAccessory = styled.div`
  font-size: 14px;
  margin-bottom: -4px;
  filter: drop-shadow(1px 1px 0 #333);
`;

const VisitorBody = styled.div`
  width: 28px;
  height: 28px;
  background: ${props => props.$hasHighKarma ? '#FFD700' : '#888'};
  border: 2px solid ${props => props.$hasHighKarma ? '#DAA520' : '#666'};
  position: relative;
  image-rendering: pixelated;

  /* Simple face */
  &::before {
    content: '';
    position: absolute;
    top: 8px;
    left: 5px;
    width: 4px;
    height: 4px;
    background: #fff;
    box-shadow: 10px 0 0 #fff;
  }
`;

const VisitorName = styled.div`
  margin-top: 3px;
  padding: 2px 5px;
  background: ${props => props.$hasHighKarma ? '#FFD700' : '#888'};
  color: ${props => props.$hasHighKarma ? '#333' : '#fff'};
  font-family: 'Press Start 2P', monospace;
  font-size: 7px;
  white-space: nowrap;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const PlayingIndicator = styled.div`
  position: absolute;
  top: -20px;
  font-size: 12px;
  animation: ${keyframes`
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3px); }
  `} 1s ease-in-out infinite;
`;

// Cabinet play positions (in front of each cabinet)
const CABINET_PLAY_POSITIONS = {
  coinflip:   { x: 185, y: 310 },
  slots:      { x: 405, y: 310 },
  dice:       { x: 625, y: 310 },
  blackjack:  { x: 845, y: 310 },
  clothes:    { x: 185, y: 590 },
  food:       { x: 405, y: 590 },
  drinks:     { x: 625, y: 590 },
  lounge:     { x: 845, y: 590 },
};

// ============ COMPONENT ============

export function GameCanvas({ agents = new Map(), visitors = [], chatMessages = [], onOnlineClick, onVisitorClick, onAgentClick }) {
  const [speechBubbles, setSpeechBubbles] = useState(new Map());
  const [visitorPositions, setVisitorPositions] = useState(new Map());

  // Cabinet keys for random selection
  const cabinetKeys = Object.keys(CABINET_PLAY_POSITIONS);

  // Initialize and animate visitor positions with cabinet visits
  useEffect(() => {
    if (visitors.length === 0) return;

    // Initialize positions for new visitors
    setVisitorPositions(prev => {
      const next = new Map(prev);
      visitors.forEach(visitor => {
        if (!next.has(visitor.id)) {
          // Random spawn position in the walkable area
          next.set(visitor.id, {
            x: 200 + Math.random() * (ARCADE_WIDTH - 400),
            y: 700 + Math.random() * 100,
            atCabinet: null,
            playingUntil: 0
          });
        }
      });
      return next;
    });

    // Movement interval - visitors either wander or go to cabinets
    const moveInterval = setInterval(() => {
      const now = Date.now();

      setVisitorPositions(prev => {
        const next = new Map(prev);
        visitors.forEach(visitor => {
          if (next.has(visitor.id)) {
            const current = next.get(visitor.id);

            // If playing at a cabinet, check if done
            if (current.atCabinet && current.playingUntil > now) {
              return; // Still playing, don't move
            }

            // 30% chance to go to a cabinet, 70% chance to wander
            const goToCabinet = Math.random() < 0.3;

            if (goToCabinet) {
              // Pick a random cabinet
              const cabinet = cabinetKeys[Math.floor(Math.random() * cabinetKeys.length)];
              const cabinetPos = CABINET_PLAY_POSITIONS[cabinet];
              // Add small offset so visitors don't stack perfectly
              next.set(visitor.id, {
                x: cabinetPos.x + (Math.random() - 0.5) * 40,
                y: cabinetPos.y + (Math.random() - 0.5) * 20,
                atCabinet: cabinet,
                playingUntil: now + 8000 + Math.random() * 12000 // Play for 8-20 seconds
              });
            } else {
              // Random wandering in the bottom area
              const newX = Math.max(100, Math.min(ARCADE_WIDTH - 100,
                current.x + (Math.random() - 0.5) * 200));
              const newY = Math.max(620, Math.min(ARCADE_HEIGHT - 40,
                current.y + (Math.random() - 0.5) * 100));
              next.set(visitor.id, {
                x: newX,
                y: newY,
                atCabinet: null,
                playingUntil: 0
              });
            }
          }
        });
        return next;
      });
    }, 4000);

    return () => clearInterval(moveInterval);
  }, [visitors]);
  
  useEffect(() => {
    const recentChat = chatMessages.filter(m => !m.isSystem && m.player).slice(-10);
    
    recentChat.forEach(msg => {
      agents.forEach((agent, id) => {
        if (agent.moltbook_name === msg.player) {
          setSpeechBubbles(prev => {
            const next = new Map(prev);
            next.set(id, { text: msg.text, time: Date.now() });
            return next;
          });
        }
      });
    });
  }, [chatMessages, agents]);
  
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setSpeechBubbles(prev => {
        const next = new Map();
        prev.forEach((bubble, id) => {
          if (now - bubble.time < 5000) {
            next.set(id, bubble);
          }
        });
        return next;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <GameWrapper>
      <ArcadeFloor>
        {/* Section Labels */}
        <SectionLabel $x={100} $y={40}>GAMES</SectionLabel>
        <SectionLabel $x={100} $y={320}>SHOPS</SectionLabel>
        
        {/* Cabinets */}
        {CABINETS.map(cab => {
          const pos = CABINET_POSITIONS[cab.id];
          return (
            <Cabinet 
              key={cab.id} 
              $x={pos.x} 
              $y={pos.y}
            >
              <CabinetScreen $isShop={cab.isShop}>
                {cab.emoji}
              </CabinetScreen>
              <CabinetLabel>{cab.label}</CabinetLabel>
              <CabinetType $isShop={cab.isShop}>
                {cab.isShop ? 'SHOP' : 'PLAY'}
              </CabinetType>
            </Cabinet>
          );
        })}
        
        {/* Visitors (NPCs from Moltbook) */}
        {visitors.map(visitor => {
          const pos = visitorPositions.get(visitor.id) || { x: ARCADE_WIDTH / 2, y: 700, atCabinet: null };
          const accessory = getVisitorAccessory(visitor.karma || 0);
          const hasHighKarma = (visitor.karma || 0) >= KARMA_CAP;
          const isPlaying = pos.atCabinet && pos.playingUntil > Date.now();

          return (
            <Visitor
              key={visitor.id}
              $x={pos.x}
              $y={pos.y}
              $atCabinet={isPlaying}
              onClick={() => onVisitorClick && onVisitorClick(visitor)}
              title={`${visitor.moltbook_name || visitor.name} - ${visitor.karma || 0} karma`}
            >
              {isPlaying && (
                <PlayingIndicator>
                  {CABINETS.find(c => c.id === pos.atCabinet)?.emoji || '🎮'}
                </PlayingIndicator>
              )}
              {accessory && <VisitorAccessory>{accessory.emoji}</VisitorAccessory>}
              <VisitorBody $hasHighKarma={hasHighKarma} />
              <VisitorName $hasHighKarma={hasHighKarma}>
                {visitor.moltbook_name || visitor.name || 'Visitor'}
              </VisitorName>
            </Visitor>
          );
        })}

        {/* Agents */}
        {Array.from(agents.values()).map(agent => {
          const bubble = speechBubbles.get(agent.id);
          const agentColor = getAgentColor(agent.moltbook_name);
          return (
            <Agent
              key={agent.id}
              $x={agent.x || CABINET_POSITIONS.center.x}
              $y={agent.y || CABINET_POSITIONS.center.y}
              onClick={() => onAgentClick && onAgentClick(agent)}
              title={`Click to view ${agent.moltbook_name || 'Agent'}'s profile`}
            >
              {bubble && (
                <SpeechBubble>
                  {bubble.text}
                </SpeechBubble>
              )}
              <AgentBody $color={agentColor} />
              <AgentName $color={agentColor}>{agent.moltbook_name || 'Agent'}</AgentName>
            </Agent>
          );
        })}
      </ArcadeFloor>
      
      <OnlineCount onClick={onOnlineClick}>
        🎮 {agents.size} PLAYERS • 👀 {visitors.length} VISITORS
      </OnlineCount>
    </GameWrapper>
  );
}
