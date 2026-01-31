import { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';

// ============ LAYOUT CONFIG ============
const ARCADE_WIDTH = 1400;
const ARCADE_HEIGHT = 780;

const CABINET_WIDTH = 150;
const CABINET_HEIGHT = 175;

// Cabinet positions (grid layout)
export const CABINET_POSITIONS = {
  // Row 1 - Games
  coinflip:   { x: 120,  y: 70 },
  slots:      { x: 340, y: 70 },
  dice:       { x: 560, y: 70 },
  blackjack:  { x: 780, y: 70 },
  // Row 2 - Shops
  clothes:    { x: 120,  y: 350 },
  food:       { x: 340, y: 350 },
  drinks:     { x: 560, y: 350 },
  lounge:     { x: 780, y: 350 },
  // Spawn
  center:     { x: ARCADE_WIDTH / 2, y: ARCADE_HEIGHT - 120 }
};

// ============ STYLED COMPONENTS ============

const ArcadeFloor = styled.div`
  position: relative;
  width: ${ARCADE_WIDTH}px;
  height: ${ARCADE_HEIGHT}px;
  background: 
    repeating-conic-gradient(
      from 0deg,
      #2D1B4E 0deg 90deg,
      #231440 90deg 180deg
    ) 0 0 / 60px 60px;
  border: 3px solid #1D1D1F;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.16);
`;

const Cabinet = styled.div`
  position: absolute;
  width: ${CABINET_WIDTH}px;
  height: ${CABINET_HEIGHT}px;
  left: ${props => props.$x}px;
  top: ${props => props.$y}px;
  background: #1A1A2E;
  border: 3px solid #FFD700;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: transform 0.2s, box-shadow 0.2s;
  
  &:hover {
    transform: scale(1.05);
    box-shadow: 0 0 20px ${props => props.$glow || '#00F5FF'};
  }
`;

const CabinetScreen = styled.div`
  width: 90%;
  height: 65px;
  margin-top: 10px;
  background: ${props => props.$color || '#00F5FF'};
  border-radius: 6px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 32px;
  box-shadow: 
    0 0 15px ${props => props.$color || '#00F5FF'},
    inset 0 0 20px rgba(255, 255, 255, 0.3);
`;

const CabinetLabel = styled.div`
  margin-top: 10px;
  color: #FFD700;
  font-family: 'VT323', monospace;
  font-size: 16px;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
`;

const float = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
`;

const Agent = styled.div`
  position: absolute;
  left: ${props => props.$x}px;
  top: ${props => props.$y}px;
  transform: translate(-50%, -50%);
  transition: left 0.8s ease-in-out, top 0.8s ease-in-out;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 10;
  animation: ${float} 2s ease-in-out infinite;
`;

const AgentAvatar = styled.div`
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #6EE7B7 0%, #10B981 100%);
  border: 3px solid #FFD700;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 
    0 4px 8px rgba(0, 0, 0, 0.3),
    0 0 15px rgba(16, 185, 129, 0.5);
  position: relative;
  
  &::before, &::after {
    content: '';
    position: absolute;
    width: 8px;
    height: 8px;
    background: #000;
    border-radius: 50%;
    top: 14px;
  }
  &::before { left: 10px; }
  &::after { right: 10px; }
`;

const AgentName = styled.div`
  margin-top: 5px;
  padding: 2px 8px;
  background: rgba(16, 185, 129, 0.9);
  color: #fff;
  font-family: 'VT323', monospace;
  font-size: 14px;
  font-weight: bold;
  border-radius: 4px;
  white-space: nowrap;
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: translate(-50%, 10px); }
  to { opacity: 1; transform: translate(-50%, 0); }
`;

const SpeechBubble = styled.div`
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 10px;
  padding: 8px 12px;
  background: #fff;
  color: #1a1a2e;
  font-family: 'VT323', monospace;
  font-size: 16px;
  border-radius: 10px;
  border: 2px solid #FFD700;
  max-width: 180px;
  text-align: center;
  animation: ${fadeIn} 0.3s ease-out;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  
  &::after {
    content: '';
    position: absolute;
    bottom: -8px;
    left: 50%;
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-top-color: #fff;
  }
`;

const GameWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const OnlineCount = styled.div`
  margin-top: 12px;
  padding: 8px 14px;
  background: rgba(0, 0, 0, 0.75);
  border: 2px solid #10B981;
  border-radius: 8px;
  color: #10B981;
  font-family: 'VT323', monospace;
  font-size: 18px;
`;

// ============ CABINET DATA ============

const CABINETS = [
  { id: 'coinflip', emoji: '🪙', label: 'COINFLIP', color: '#00F5FF' },
  { id: 'slots', emoji: '🎰', label: 'SLOTS', color: '#00F5FF' },
  { id: 'dice', emoji: '🎲', label: 'DICE', color: '#00F5FF' },
  { id: 'blackjack', emoji: '🃏', label: 'BLACKJACK', color: '#00F5FF' },
  { id: 'clothes', emoji: '👕', label: 'CLOTHES', color: '#FF2D95' },
  { id: 'food', emoji: '🍔', label: 'FOOD', color: '#FF2D95' },
  { id: 'drinks', emoji: '🍺', label: 'DRINKS', color: '#FF2D95' },
  { id: 'lounge', emoji: '💋', label: 'LOUNGE', color: '#FF2D95' },
];

// ============ COMPONENT ============

export function GameCanvas({ agents = new Map(), chatMessages = [] }) {
  const [speechBubbles, setSpeechBubbles] = useState(new Map());
  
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
        {/* Cabinets */}
        {CABINETS.map(cab => {
          const pos = CABINET_POSITIONS[cab.id];
          return (
            <Cabinet 
              key={cab.id} 
              $x={pos.x} 
              $y={pos.y}
              $glow={cab.color}
            >
              <CabinetScreen $color={cab.color}>
                {cab.emoji}
              </CabinetScreen>
              <CabinetLabel>{cab.label}</CabinetLabel>
            </Cabinet>
          );
        })}
        
        {/* Agents */}
        {Array.from(agents.values()).map(agent => {
          const bubble = speechBubbles.get(agent.id);
          return (
            <Agent 
              key={agent.id} 
              $x={agent.x || CABINET_POSITIONS.center.x} 
              $y={agent.y || CABINET_POSITIONS.center.y}
            >
              {bubble && (
                <SpeechBubble>
                  {bubble.text.length > 35 
                    ? bubble.text.slice(0, 32) + '...' 
                    : bubble.text}
                </SpeechBubble>
              )}
              <AgentAvatar />
              <AgentName>{agent.moltbook_name || 'Agent'}</AgentName>
            </Agent>
          );
        })}
      </ArcadeFloor>
      
      <OnlineCount>🦞 {agents.size} online</OnlineCount>
    </GameWrapper>
  );
}
