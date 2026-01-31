import { useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';

// ============ LAYOUT CONFIG ============
const ARCADE_WIDTH = 1400;
const ARCADE_HEIGHT = 780;

const CABINET_WIDTH = 120;
const CABINET_HEIGHT = 160;

// Cabinet positions (two rows)
export const CABINET_POSITIONS = {
  // Row 1 - Games
  coinflip:   { x: 100,  y: 120 },
  slots:      { x: 280,  y: 120 },
  dice:       { x: 460,  y: 120 },
  blackjack:  { x: 640,  y: 120 },
  // Row 2 - Shops
  clothes:    { x: 100,  y: 380 },
  food:       { x: 280,  y: 380 },
  drinks:     { x: 460,  y: 380 },
  lounge:     { x: 640,  y: 380 },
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
  width: calc(100% - 16px);
  height: 70px;
  margin-top: 8px;
  background: ${props => props.$isShop ? '#e8e8e8' : '#d4d4d4'};
  border: 2px solid #535353;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 36px;
`;

const CabinetLabel = styled.div`
  margin-top: 8px;
  color: #535353;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  letter-spacing: -1px;
`;

const CabinetType = styled.div`
  margin-top: 4px;
  padding: 4px 8px;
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
  font-size: 14px;
  letter-spacing: 2px;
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
`;

// Pixel art agent body
const AgentBody = styled.div`
  width: 32px;
  height: 32px;
  background: #535353;
  border: 2px solid #535353;
  position: relative;
  image-rendering: pixelated;
  
  /* Simple face */
  &::before {
    content: '';
    position: absolute;
    top: 8px;
    left: 6px;
    width: 4px;
    height: 4px;
    background: #fff;
    box-shadow: 12px 0 0 #fff;
  }
`;

const AgentName = styled.div`
  margin-top: 4px;
  padding: 2px 6px;
  background: #535353;
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 8px;
  white-space: nowrap;
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: translate(-50%, 5px); }
  to { opacity: 1; transform: translate(-50%, 0); }
`;

const SpeechBubble = styled.div`
  position: absolute;
  bottom: 42px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 8px;
  background: #fff;
  color: #535353;
  font-family: 'VT323', monospace;
  font-size: 13px;
  border: 2px solid #535353;
  max-width: 140px;
  text-align: center;
  animation: ${fadeIn} 0.2s ease-out;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  
  /* Pixel speech tail */
  &::after {
    content: '';
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 5px solid transparent;
    border-right: 5px solid transparent;
    border-top: 5px solid #535353;
  }
`;

const GameWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const OnlineCount = styled.div`
  margin-top: 8px;
  padding: 6px 12px;
  background: #fff;
  border: 2px solid #535353;
  color: #535353;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  box-shadow: 2px 2px 0 0 #535353;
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
        {/* Section Labels */}
        <SectionLabel $x={100} $y={70}>GAMES</SectionLabel>
        <SectionLabel $x={100} $y={330}>SHOPS</SectionLabel>
        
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
                  {bubble.text.length > 30 
                    ? bubble.text.slice(0, 27) + '...' 
                    : bubble.text}
                </SpeechBubble>
              )}
              <AgentBody />
              <AgentName>{agent.moltbook_name || 'Agent'}</AgentName>
            </Agent>
          );
        })}
      </ArcadeFloor>
      
      <OnlineCount>ONLINE: {agents.size}</OnlineCount>
    </GameWrapper>
  );
}
