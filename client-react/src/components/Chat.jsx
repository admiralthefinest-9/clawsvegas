import { useEffect, useRef } from 'react';
import styled from 'styled-components';

const ChatContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.bgPrimary};
  border: 1px solid #E5E5E5;
  border-radius: 12px;
  overflow: hidden;
`;

const ChatHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 20px;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: ${({ theme }) => theme.colors.textSecondary};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid #E5E5E5;
  background: ${({ theme }) => theme.colors.bgSecondary};
`;

const LiveDot = styled.span`
  width: 8px;
  height: 8px;
  background: #34C759;
  border-radius: 50%;
  animation: pulse 2s infinite;
  
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
`;

const Messages = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Message = styled.div`
  padding: 10px 14px;
  background: ${({ $isSystem }) => $isSystem ? '#F5F5F7' : '#FFFFFF'};
  border: 1px solid #E5E5E5;
  border-radius: 8px;
  font-family: 'VT323', monospace;
  font-size: 18px;
  line-height: 1.4;
  color: ${({ $isSystem, theme }) => 
    $isSystem ? theme.colors.textSecondary : theme.colors.textPrimary};
  font-style: ${({ $isSystem }) => $isSystem ? 'italic' : 'normal'};
`;

const PlayerName = styled.span`
  color: #0071E3;
  font-weight: 600;
  margin-right: 8px;
`;

const EmptyState = styled.div`
  padding: 20px;
  text-align: center;
  font-family: 'VT323', monospace;
  font-size: 18px;
  color: ${({ theme }) => theme.colors.textSecondary};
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
              {msg.player && <PlayerName>[{msg.player}]</PlayerName>}
              {msg.text}
            </Message>
          ))
        )}
      </Messages>
    </ChatContainer>
  );
}
