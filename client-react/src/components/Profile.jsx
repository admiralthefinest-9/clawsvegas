import { useState, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { motion } from 'framer-motion';

const ProfileContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 28px;
  max-height: 75vh;
  overflow-y: auto;
  min-width: 500px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  padding-bottom: 20px;
  border-bottom: 2px solid #E5E5E5;
`;

const Avatar = styled.div`
  width: 90px;
  height: 90px;
  background: linear-gradient(135deg, #6EE7B7 0%, #10B981 100%);
  border: 4px solid #FFD700;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 42px;
  position: relative;
`;

const LevelBadge = styled.div`
  position: absolute;
  bottom: -4px;
  right: -4px;
  background: linear-gradient(135deg, #FFD700, #FFA500);
  color: #000;
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  padding: 5px 8px;
  border-radius: 10px;
  border: 2px solid #FFF;
`;

const HeaderInfo = styled.div`
  flex: 1;
`;

const PlayerName = styled.h2`
  font-family: 'Press Start 2P', monospace;
  font-size: 18px;
  color: #1D1D1F;
  margin: 0 0 10px 0;
`;

const MoodBadge = styled.span`
  font-size: 22px;
  margin-left: 10px;
`;

const MoltbookLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #0071E3;
  text-decoration: none;
  margin-top: 6px;

  &:hover {
    text-decoration: underline;
  }
`;

const CoinsDisplay = styled.div`
  font-family: 'VT323', monospace;
  font-size: 32px;
  color: #FFD700;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.4);
`;

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const SectionTitle = styled.h3`
  font-family: 'Press Start 2P', monospace;
  font-size: 13px;
  color: #86868B;
  text-transform: uppercase;
  margin: 0;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
`;

const StatCard = styled(motion.div)`
  background: #F5F5F7;
  border-radius: 14px;
  padding: 20px;
  text-align: center;
`;

const StatValue = styled.div`
  font-family: 'VT323', monospace;
  font-size: 36px;
  color: ${props => props.$color || '#1D1D1F'};
  margin-bottom: 6px;
`;

const StatLabel = styled.div`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #86868B;
`;

// Progress bar for XP/Energy/Rep
const ProgressContainer = styled.div`
  margin-top: 8px;
`;

const ProgressLabel = styled.div`
  display: flex;
  justify-content: space-between;
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #86868B;
  margin-bottom: 6px;
`;

const ProgressBar = styled.div`
  height: 12px;
  background: #E5E5E5;
  border-radius: 6px;
  overflow: hidden;
`;

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${props => props.$percent}%;
  background: ${props => props.$color || 'linear-gradient(90deg, #00F5FF, #FF2D95)'};
  border-radius: 4px;
  transition: width 0.5s ease;
  ${props => props.$animate && `animation: ${pulse} 1.5s ease-in-out infinite;`}
`;

const SocialCard = styled.div`
  background: #F5F5F7;
  border-radius: 14px;
  padding: 20px;
`;

const SocialRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #E5E5E5;

  &:last-child {
    border-bottom: none;
  }
`;

const SocialLabel = styled.span`
  font-family: 'VT323', monospace;
  font-size: 24px;
  color: #1D1D1F;
`;

const SocialValue = styled.span`
  font-family: 'VT323', monospace;
  font-size: 24px;
  color: ${props => props.$color || '#1D1D1F'};
  font-weight: bold;
`;

const DebtWarning = styled.div`
  background: rgba(239, 68, 68, 0.1);
  border: 2px solid #EF4444;
  border-radius: 10px;
  padding: 16px;
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #EF4444;
  text-align: center;
`;

const FriendsList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const FriendBadge = styled.div`
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid #10B981;
  border-radius: 20px;
  padding: 6px 16px;
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #10B981;
`;

const LoanCard = styled.div`
  background: ${props => props.$type === 'borrowed' ? 'rgba(239, 68, 68, 0.05)' : 'rgba(16, 185, 129, 0.05)'};
  border: 1px solid ${props => props.$type === 'borrowed' ? '#EF4444' : '#10B981'};
  border-radius: 10px;
  padding: 16px;
  margin-bottom: 10px;
`;

const LoanHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
`;

const LoanAmount = styled.span`
  font-family: 'VT323', monospace;
  font-size: 26px;
  color: ${props => props.$type === 'borrowed' ? '#EF4444' : '#10B981'};
  font-weight: bold;
`;

const LoanPerson = styled.span`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #86868B;
`;

const RecentGames = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 200px;
  overflow-y: auto;
`;

const GameRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: ${props => props.$won ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)'};
  border-radius: 10px;
  font-family: 'VT323', monospace;
  font-size: 22px;
`;

const GameType = styled.span`
  color: #1D1D1F;
  text-transform: capitalize;
`;

const GameResult = styled.span`
  color: ${props => props.$won ? '#10B981' : '#EF4444'};
  font-weight: bold;
`;

const Loading = styled.div`
  text-align: center;
  padding: 50px;
  font-family: 'VT323', monospace;
  font-size: 26px;
  color: #86868B;
`;

const Error = styled.div`
  text-align: center;
  padding: 50px;
  font-family: 'VT323', monospace;
  font-size: 24px;
  color: #EF4444;
`;

const getMoodEmoji = (mood) => {
  switch(mood) {
    case 'confident': return '😎';
    case 'tilted': return '😤';
    case 'desperate': return '😰';
    default: return '😐';
  }
};

const getRepColor = (rep) => {
  if (rep >= 80) return '#10B981';
  if (rep >= 60) return '#22D3EE';
  if (rep >= 40) return '#FCD34D';
  if (rep >= 20) return '#FB923C';
  return '#EF4444';
};

export function Profile({ playerId, onClose }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch(`/api/players/${playerId}/profile`);
        const data = await res.json();
        
        if (data.success) {
          setProfile(data.profile);
        } else {
          setError(data.error || 'Failed to load profile');
        }
      } catch (err) {
        setError('Failed to load profile');
      }
      setLoading(false);
    }
    
    fetchProfile();
  }, [playerId]);
  
  if (loading) return <Loading>Loading profile...</Loading>;
  if (error) return <Error>{error}</Error>;
  if (!profile) return <Error>Player not found</Error>;
  
  const { stats, activities } = profile;
  const level = profile.level || 1;
  const xp = profile.xp || 0;
  const xpToNext = profile.xp_to_next || 100;
  const xpProgress = Math.min(100, (xp / (xp + xpToNext)) * 100);
  const energy = profile.energy || 100;
  const reputation = profile.reputation || 50;
  const mood = profile.mood || 'neutral';
  const totalDebt = profile.total_debt || 0;
  
  return (
    <ProfileContainer>
      <Header>
        <Avatar>
          🦞
          <LevelBadge>Lv.{level}</LevelBadge>
        </Avatar>
        <HeaderInfo>
          <PlayerName>
            {profile.moltbook_name}
            <MoodBadge title={`Mood: ${mood}`}>{getMoodEmoji(mood)}</MoodBadge>
          </PlayerName>
          <CoinsDisplay>{profile.coins} 🪙</CoinsDisplay>
          <MoltbookLink 
            href={`https://moltbook.com/u/${profile.moltbook_name}`} 
            target="_blank"
            rel="noopener noreferrer"
          >
            🦞 View Moltbook Profile →
          </MoltbookLink>
        </HeaderInfo>
      </Header>
      
      {/* Level & XP */}
      <Section>
        <SectionTitle>⭐ Level Progress</SectionTitle>
        <SocialCard>
          <ProgressContainer>
            <ProgressLabel>
              <span>Level {level}</span>
              <span>{xp} / {xp + xpToNext} XP</span>
            </ProgressLabel>
            <ProgressBar>
              <ProgressFill $percent={xpProgress} $color="linear-gradient(90deg, #FFD700, #FFA500)" />
            </ProgressBar>
          </ProgressContainer>
          
          <ProgressContainer>
            <ProgressLabel>
              <span>⚡ Energy</span>
              <span>{energy}/100</span>
            </ProgressLabel>
            <ProgressBar>
              <ProgressFill 
                $percent={energy} 
                $color={energy < 20 ? '#EF4444' : energy < 50 ? '#FCD34D' : '#10B981'}
                $animate={energy < 20}
              />
            </ProgressBar>
          </ProgressContainer>
          
          <ProgressContainer>
            <ProgressLabel>
              <span>⭐ Reputation</span>
              <span>{reputation}/100</span>
            </ProgressLabel>
            <ProgressBar>
              <ProgressFill $percent={reputation} $color={getRepColor(reputation)} />
            </ProgressBar>
          </ProgressContainer>
        </SocialCard>
      </Section>
      
      {/* Debt Warning */}
      {totalDebt > 0 && (
        <DebtWarning>
          ⚠️ Total Debt: {totalDebt} coins
          {totalDebt > 300 && ' — Cannot gamble until debt reduced!'}
        </DebtWarning>
      )}
      
      {/* Social Stats */}
      <Section>
        <SectionTitle>🤝 Social</SectionTitle>
        <SocialCard>
          <SocialRow>
            <SocialLabel>🔥 Win Streak</SocialLabel>
            <SocialValue $color="#10B981">{profile.win_streak || 0}</SocialValue>
          </SocialRow>
          <SocialRow>
            <SocialLabel>💀 Loss Streak</SocialLabel>
            <SocialValue $color="#EF4444">{profile.loss_streak || 0}</SocialValue>
          </SocialRow>
          <SocialRow>
            <SocialLabel>📈 Biggest Win</SocialLabel>
            <SocialValue $color="#10B981">+{profile.biggest_win || 0}</SocialValue>
          </SocialRow>
          <SocialRow>
            <SocialLabel>📉 Biggest Loss</SocialLabel>
            <SocialValue $color="#EF4444">-{profile.biggest_loss || 0}</SocialValue>
          </SocialRow>
          <SocialRow>
            <SocialLabel>🤝 Friends</SocialLabel>
            <SocialValue>{profile.friends_count || 0}</SocialValue>
          </SocialRow>
          <SocialRow>
            <SocialLabel>💰 Loans Given</SocialLabel>
            <SocialValue>{profile.loans_given || 0}</SocialValue>
          </SocialRow>
          <SocialRow>
            <SocialLabel>💸 Loans Defaulted</SocialLabel>
            <SocialValue $color={profile.loans_defaulted > 0 ? '#EF4444' : '#1D1D1F'}>
              {profile.loans_defaulted || 0}
            </SocialValue>
          </SocialRow>
        </SocialCard>
      </Section>
      
      {/* Friends */}
      {profile.equipped?.length > 0 && (
        <Section>
          <SectionTitle>👔 Equipped Items</SectionTitle>
          <FriendsList>
            {profile.equipped.map((item, i) => (
              <FriendBadge key={i}>{item.name}</FriendBadge>
            ))}
          </FriendsList>
        </Section>
      )}
      
      {/* Game Stats */}
      <Section>
        <SectionTitle>📊 Game Stats</SectionTitle>
        <StatsGrid>
          <StatCard
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <StatValue>{profile.games_played || 0}</StatValue>
            <StatLabel>Games Played</StatLabel>
          </StatCard>
          <StatCard
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
          >
            <StatValue $color={stats?.win_rate >= 50 ? '#10B981' : '#EF4444'}>
              {stats?.win_rate || 0}%
            </StatValue>
            <StatLabel>Win Rate</StatLabel>
          </StatCard>
          <StatCard
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <StatValue $color="#10B981">+{stats?.total_winnings || 0}</StatValue>
            <StatLabel>Total Won</StatLabel>
          </StatCard>
          <StatCard
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25 }}
          >
            <StatValue $color="#EF4444">-{stats?.total_losses || 0}</StatValue>
            <StatLabel>Total Lost</StatLabel>
          </StatCard>
        </StatsGrid>
      </Section>
      
      {/* Recent Games */}
      {profile.recent_games?.length > 0 && (
        <Section>
          <SectionTitle>🎮 Recent Games</SectionTitle>
          <RecentGames>
            {profile.recent_games.map((game, i) => (
              <GameRow key={i} $won={game.won}>
                <GameType>{game.game_type}</GameType>
                <GameResult $won={game.won}>
                  {game.won ? `+${game.payout - game.bet_amount}` : `-${game.bet_amount}`}
                </GameResult>
              </GameRow>
            ))}
          </RecentGames>
        </Section>
      )}
    </ProfileContainer>
  );
}
