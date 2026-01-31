import { useState, useEffect, useRef, useCallback } from 'react';

const PLAYER_SPEED = 200; // pixels per second
const PLAYER_SIZE = 32;

export function useGameLoop(canvasSize, sendPosition) {
  const [player, setPlayer] = useState({
    x: 400,
    y: 300,
    direction: 'down'
  });
  
  const keysRef = useRef({});
  const lastUpdateRef = useRef(Date.now());
  const lastPositionSendRef = useRef(0);
  
  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        keysRef.current[e.key.toLowerCase()] = true;
        // Prevent scrolling
        if (e.key.startsWith('Arrow')) {
          e.preventDefault();
        }
      }
    };
    
    const handleKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);
  
  // Game loop
  useEffect(() => {
    let animationId;
    
    const gameLoop = () => {
      const now = Date.now();
      const dt = (now - lastUpdateRef.current) / 1000;
      lastUpdateRef.current = now;
      
      const keys = keysRef.current;
      let dx = 0;
      let dy = 0;
      let newDirection = null;
      
      if (keys['w'] || keys['arrowup']) {
        dy -= 1;
        newDirection = 'up';
      }
      if (keys['s'] || keys['arrowdown']) {
        dy += 1;
        newDirection = 'down';
      }
      if (keys['a'] || keys['arrowleft']) {
        dx -= 1;
        newDirection = 'left';
      }
      if (keys['d'] || keys['arrowright']) {
        dx += 1;
        newDirection = 'right';
      }
      
      // Normalize diagonal movement
      if (dx !== 0 && dy !== 0) {
        const len = Math.sqrt(dx * dx + dy * dy);
        dx /= len;
        dy /= len;
      }
      
      if (dx !== 0 || dy !== 0) {
        setPlayer(prev => {
          let newX = prev.x + dx * PLAYER_SPEED * dt;
          let newY = prev.y + dy * PLAYER_SPEED * dt;
          
          // Bounds check
          if (canvasSize.width && canvasSize.height) {
            newX = Math.max(PLAYER_SIZE / 2, Math.min(canvasSize.width - PLAYER_SIZE / 2, newX));
            newY = Math.max(PLAYER_SIZE / 2, Math.min(canvasSize.height - PLAYER_SIZE / 2, newY));
          }
          
          return {
            x: newX,
            y: newY,
            direction: newDirection || prev.direction
          };
        });
      }
      
      // Send position to server periodically
      if (now - lastPositionSendRef.current > 100) {
        setPlayer(current => {
          if (sendPosition) {
            sendPosition(current.x, current.y, current.direction);
          }
          return current;
        });
        lastPositionSendRef.current = now;
      }
      
      animationId = requestAnimationFrame(gameLoop);
    };
    
    animationId = requestAnimationFrame(gameLoop);
    
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [canvasSize, sendPosition]);
  
  return { player, setPlayer };
}
