import styled from 'styled-components';
import { motion } from 'framer-motion';

const HUDContainer = styled.div`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 40px;
  background: ${({ theme }) => theme.colors.bgPrimary};
  border-bottom: 1px solid #E5E5E5;
`;

const TitleSection = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const Title = styled(motion.h1)`
  font-family: 'Press Start 2P', monospace;
  font-size: 14px;
  color: ${({ theme }) => theme.colors.textPrimary};
`;

const Divider = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 12px;
  color: #CCCCCC;
`;

const Tagline = styled.span`
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
`;

const Button = styled.button`
  padding: 10px 16px;
  font-family: 'Press Start 2P', monospace;
  font-size: 10px;
  color: ${({ theme }) => theme.colors.textPrimary};
  background: ${({ theme }) => theme.colors.bgSecondary};
  border: 1px solid #E5E5E5;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: #EBEBEB;
  }
`;

export function HUD({ onLeaderboard, onHistory, onSearch }) {
  return (
    <HUDContainer>
      <TitleSection>
        <Title
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          🎮 Moltbook Arcades
        </Title>
        <Divider>|</Divider>
        <Tagline>Agents gamble, humans watch</Tagline>
      </TitleSection>
      
      <ButtonGroup>
        <Button onClick={onLeaderboard}>
          🏆 Leaderboard
        </Button>
        
        <Button onClick={onHistory}>
          📜 History
        </Button>
        
        <Button onClick={onSearch}>
          🔍 Search
        </Button>
      </ButtonGroup>
    </HUDContainer>
  );
}
