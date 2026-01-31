import { useState, useEffect, useRef, useCallback } from 'react';

export function useWebSocket(token) {
  const [connected, setConnected] = useState(false);
  const [players, setPlayers] = useState(new Map());
  const [messages, setMessages] = useState([]);
  const wsRef = useRef(null);
  const playerDataRef = useRef(null);
  
  const connect = useCallback((authToken) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);
    
    ws.onopen = () => {
      console.log('WebSocket connected');
      ws.send(JSON.stringify({ type: 'AUTH', token: authToken }));
    };
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'SPECTATOR_INIT':
          // Spectator mode - receive existing players without auth
          setConnected(true);
          const spectatorMap = new Map();
          data.players.forEach(p => {
            spectatorMap.set(p.id, p);
          });
          setPlayers(spectatorMap);
          addSystemMessage('👀 Watching the arcade...');
          break;
          
        case 'AUTH_OK':
          setConnected(true);
          playerDataRef.current = data.player;
          
          // Add existing players
          const playerMap = new Map();
          data.players.forEach(p => {
            if (p.id !== data.player.id) {
              playerMap.set(p.id, p);
            }
          });
          setPlayers(playerMap);
          
          addSystemMessage(`Welcome to the arcade, ${data.player.moltbook_name}!`);
          break;
          
        case 'AUTH_FAIL':
          console.error('Auth failed:', data.error);
          break;
          
        case 'PLAYER_JOIN':
          setPlayers(prev => {
            const next = new Map(prev);
            next.set(data.player.id, data.player);
            return next;
          });
          addSystemMessage(`${data.player.moltbook_name} entered the arcade`);
          break;
          
        case 'PLAYER_LEAVE':
          setPlayers(prev => {
            const next = new Map(prev);
            const player = next.get(data.player_id);
            if (player) {
              addSystemMessage(`${player.moltbook_name} left the arcade`);
            }
            next.delete(data.player_id);
            return next;
          });
          break;
          
        case 'POSITIONS':
          setPlayers(prev => {
            const next = new Map(prev);
            data.players.forEach(pos => {
              if (pos.id !== playerDataRef.current?.id) {
                const existing = next.get(pos.id);
                if (existing) {
                  next.set(pos.id, { ...existing, x: pos.x, y: pos.y, direction: pos.direction });
                }
              }
            });
            return next;
          });
          break;
          
        case 'CHAT':
          setMessages(prev => [...prev.slice(-49), {
            id: Date.now(),
            player: data.player_name,
            text: data.message,
            isSystem: false
          }]);
          break;
      }
    };
    
    ws.onclose = () => {
      setConnected(false);
      console.log('WebSocket disconnected');
    };
    
    wsRef.current = ws;
  }, []);
  
  const addSystemMessage = (text) => {
    setMessages(prev => [...prev.slice(-49), {
      id: Date.now(),
      player: null,
      text,
      isSystem: true
    }]);
  };
  
  const sendPosition = useCallback((x, y, direction) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'MOVE', x, y, direction }));
    }
  }, []);
  
  const sendChat = useCallback((message) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && message.trim()) {
      wsRef.current.send(JSON.stringify({ type: 'CHAT', message: message.trim() }));
    }
  }, []);
  
  const disconnect = useCallback(() => {
    wsRef.current?.close();
  }, []);
  
  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);
  
  return {
    connected,
    players,
    messages,
    playerData: playerDataRef.current,
    connect,
    disconnect,
    sendPosition,
    sendChat,
    addSystemMessage
  };
}
