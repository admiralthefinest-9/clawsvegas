import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';

const Overlay = styled(motion.div)`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

const ModalContent = styled(motion.div)`
  background: #f7f7f7;
  border: 2px solid #535353;
  padding: 24px;
  min-width: 420px;
  max-width: 580px;
  max-height: 80vh;
  overflow-y: auto;
  position: relative;
  box-shadow:
    4px 0 0 0 #535353,
    0 4px 0 0 #535353,
    4px 4px 0 0 #535353;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 2px solid #535353;
`;

const Title = styled.h2`
  font-family: 'Press Start 2P', monospace;
  font-size: 12px;
  color: #535353;
  margin: 0;
  letter-spacing: 1px;
`;

const CloseButton = styled.button`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  padding: 8px 12px;
  background: #fff;
  border: 2px solid #535353;
  color: #535353;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    background: #535353;
    color: #fff;
  }
`;

export function Modal({ isOpen, onClose, title, children }) {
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
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
          >
            <Header>
              <Title>{title || 'MODAL'}</Title>
              <CloseButton onClick={onClose}>CLOSE</CloseButton>
            </Header>
            {children}
          </ModalContent>
        </Overlay>
      )}
    </AnimatePresence>
  );
}
