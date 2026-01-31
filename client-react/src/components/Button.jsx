import styled from 'styled-components';
import { motion } from 'framer-motion';

const StyledButton = styled(motion.button)`
  font-family: ${({ theme }) => theme.fonts.body};
  padding: 10px 20px;
  font-size: 20px;
  border: 2px solid ${({ $variant, theme }) => 
    $variant === 'gold' ? theme.colors.gold :
    $variant === 'magenta' ? theme.colors.neonMagenta :
    theme.colors.neonCyan};
  background: linear-gradient(
    180deg,
    ${({ theme }) => theme.colors.bgCharcoal} 0%,
    ${({ theme }) => theme.colors.bgNearBlack} 100%
  );
  color: ${({ theme }) => theme.colors.cream};
  cursor: pointer;
  border-radius: 8px;
  position: relative;
  overflow: hidden;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
  
  /* Beveled 3D effect */
  box-shadow: 
    inset 0 2px 0 rgba(255,255,255,0.1),
    inset 0 -2px 0 rgba(0,0,0,0.3),
    0 4px 0 ${({ theme }) => theme.colors.bgNearBlack},
    ${({ $variant, theme }) => 
      $variant === 'gold' ? theme.shadows.gold :
      $variant === 'magenta' ? theme.shadows.neonPink :
      theme.shadows.neonCyan};
  
  &:hover {
    filter: brightness(1.2);
  }
  
  &:active {
    transform: translateY(2px);
    box-shadow: 
      inset 0 2px 0 rgba(255,255,255,0.1),
      inset 0 -2px 0 rgba(0,0,0,0.3),
      0 2px 0 ${({ theme }) => theme.colors.bgNearBlack};
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    filter: grayscale(0.5);
  }
`;

export function Button({ children, variant = 'cyan', size = 'normal', onClick, disabled, ...props }) {
  return (
    <StyledButton
      $variant={variant}
      $size={size}
      onClick={onClick}
      disabled={disabled}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      {...props}
    >
      {children}
    </StyledButton>
  );
}
