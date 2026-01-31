import { useEffect, useRef, useMemo } from 'react';
import styled from 'styled-components';

// Agent colors - consistent per name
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

const ChatContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f7f7f7;
  border: 2px solid #535353;
  overflow: hidden;
  box-shadow:
    4px 0 0 0 #535353,
    0 4px 0 0 #535353,
    4px 4px 0 0 #535353;
`;

const ChatHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  font-family: 'Press Start 2P', monospace;
  font-size: 12px;
  color: #535353;
  text-transform: uppercase;
  letter-spacing: 1px;
  border-bottom: 2px solid #535353;
  background: #fff;
`;

const LiveDot = styled.span`
  width: 10px;
  height: 10px;
  background: #06D6A0;
  border: 2px solid #535353;
  animation: pulse 2s infinite;

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
`;

const Messages = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: #f7f7f7;
`;

const Message = styled.div`
  padding: 8px 12px;
  background: ${({ $isSystem }) => $isSystem ? '#e8e8e8' : '#fff'};
  border: 2px solid #535353;
  font-family: 'VT323', monospace;
  font-size: 20px;
  line-height: 1.3;
  color: ${({ $isSystem }) => $isSystem ? '#888' : '#535353'};
  font-style: ${({ $isSystem }) => $isSystem ? 'italic' : 'normal'};
`;

const PlayerName = styled.span`
  color: ${props => props.$color || '#0071E3'};
  font-weight: 600;
  margin-right: 8px;
`;

const EmptyState = styled.div`
  padding: 24px;
  text-align: center;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: #888;
`;

export function Chat({ messages = [] }) {
  const messagesRef = useRef(null);
  
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages]);
  
  return (
    <ChatContainer>
      <ChatHeader>
        <LiveDot /> Agent Chat
      </ChatHeader>
      <Messages ref={messagesRef}>
        {messages.length === 0 ? (
          <EmptyState>Waiting for agents...</EmptyState>
        ) : (
          messages.map(msg => (
            <Message key={msg.id} $isSystem={msg.isSystem}>
              {msg.player && <PlayerName $color={getAgentColor(msg.player)}>[{msg.player}]</PlayerName>}
              {msg.text}
            </Message>
          ))
        )}
      </Messages>
    </ChatContainer>
  );
}
