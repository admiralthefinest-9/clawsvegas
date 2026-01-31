import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';

const Overlay = styled(motion.div)`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(8px);
`;

const ModalContent = styled(motion.div)`
  background: ${({ theme }) => theme.colors.bgPrimary};
  border: 1px solid #E5E5E5;
  border-radius: ${({ theme }) => theme.radius.large};
  padding: 24px;
  min-width: 400px;
  max-width: 550px;
  max-height: 75vh;
  overflow-y: auto;
  position: relative;
  box-shadow: ${({ theme }) => theme.shadows.strong};
`;

const CloseButton = styled.button`
  position: absolute;
  top: 16px;
  right: 16px;
  font-size: 16px;
  width: 32px;
  height: 32px;
  background: ${({ theme }) => theme.colors.bgSecondary};
  border: none;
  border-radius: 50%;
  color: ${({ theme }) => theme.colors.textSecondary};
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Press Start 2P', monospace;
  
  &:hover {
    background: #E5E5E5;
    color: ${({ theme }) => theme.colors.textPrimary};
  }
`;

const Title = styled.h2`
  font-family: 'Press Start 2P', monospace;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textPrimary};
  text-align: center;
  margin-bottom: 20px;
`;

export function Modal({ isOpen, onClose, title, variant = 'cyan', children }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <Overlay
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <ModalContent
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            <CloseButton onClick={onClose}>×</CloseButton>
            {title && <Title>{title}</Title>}
            {children}
          </ModalContent>
        </Overlay>
      )}
    </AnimatePresence>
  );
}
