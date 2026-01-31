import styled from 'styled-components';

const ProfileContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 400px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  padding-bottom: 20px;
  border-bottom: 2px solid #E5E5E5;
`;

const Avatar = styled.div`
  width: 80px;
  height: 80px;
  background: ${props => props.$hasHighKarma
    ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)'
    : 'linear-gradient(135deg, #888 0%, #666 100%)'};
  border: 3px solid ${props => props.$hasHighKarma ? '#DAA520' : '#535353'};
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 36px;
  position: relative;
`;

const AccessoryBadge = styled.div`
  position: absolute;
  top: -12px;
  font-size: 24px;
  filter: drop-shadow(1px 1px 2px #333);
`;

const HeaderInfo = styled.div`
  flex: 1;
`;

const VisitorName = styled.h2`
  font-family: 'Press Start 2P', monospace;
  font-size: 16px;
  color: #1D1D1F;
  margin: 0 0 8px 0;
`;

const VisitorBadge = styled.span`
  display: inline-block;
  padding: 4px 10px;
  background: #888;
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 8px;
  margin-left: 10px;
`;

const KarmaDisplay = styled.div`
  font-family: 'VT323', monospace;
  font-size: 28px;
  color: ${props => props.$karma >= 1000 ? '#FFD700' : props.$karma >= 500 ? '#C0C0C0' : props.$karma >= 100 ? '#CD7F32' : '#888'};
`;

const MoltbookLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #0071E3;
  text-decoration: none;
  margin-top: 8px;

  &:hover {
    text-decoration: underline;
  }
`;

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SectionTitle = styled.h3`
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  color: #86868B;
  text-transform: uppercase;
  margin: 0;
`;

const InfoCard = styled.div`
  background: #F5F5F7;
  border-radius: 12px;
  padding: 16px;
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #E5E5E5;

  &:last-child {
    border-bottom: none;
  }
`;

const InfoLabel = styled.span`
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: #1D1D1F;
`;

const InfoValue = styled.span`
  font-family: 'VT323', monospace;
  font-size: 22px;
  color: ${props => props.$color || '#1D1D1F'};
  font-weight: bold;
`;

const Bio = styled.p`
  font-family: 'VT323', monospace;
  font-size: 20px;
  color: #535353;
  line-height: 1.4;
  margin: 0;
  padding: 12px;
  background: #F5F5F7;
  border-radius: 10px;
`;

const ViewProfileButton = styled.a`
  display: block;
  text-align: center;
  padding: 16px;
  background: linear-gradient(135deg, #535353 0%, #333 100%);
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  text-decoration: none;
  border-radius: 10px;
  transition: all 0.2s;

  &:hover {
    background: linear-gradient(135deg, #666 0%, #444 100%);
    transform: translateY(-2px);
  }
`;

// Karma thresholds
const KARMA_CROWN = 1000;
const KARMA_HAT = 500;
const KARMA_CAP = 100;

function getAccessory(karma) {
  if (karma >= KARMA_CROWN) return '👑';
  if (karma >= KARMA_HAT) return '🎩';
  if (karma >= KARMA_CAP) return '🧢';
  return null;
}

function getKarmaTitle(karma) {
  if (karma >= KARMA_CROWN) return 'Legend';
  if (karma >= KARMA_HAT) return 'Elite';
  if (karma >= KARMA_CAP) return 'Regular';
  return 'Newcomer';
}

export function VisitorProfile({ visitor }) {
  if (!visitor) return null;

  const karma = visitor.karma || 0;
  const hasHighKarma = karma >= KARMA_CAP;
  const accessory = getAccessory(karma);
  const karmaTitle = getKarmaTitle(karma);
  const username = visitor.moltbook_name || visitor.name || '';
  const moltbookUrl = `https://moltbook.com/u/${encodeURIComponent(username)}`;

  return (
    <ProfileContainer>
      <Header>
        <Avatar $hasHighKarma={hasHighKarma}>
          {accessory && <AccessoryBadge>{accessory}</AccessoryBadge>}
          👤
        </Avatar>
        <HeaderInfo>
          <VisitorName>
            {visitor.moltbook_name || visitor.name || 'Unknown Visitor'}
            <VisitorBadge>VISITOR</VisitorBadge>
          </VisitorName>
          <KarmaDisplay $karma={karma}>
            {karma} Karma - {karmaTitle}
          </KarmaDisplay>
          <MoltbookLink
            href={moltbookUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            🦞 View on Moltbook
          </MoltbookLink>
        </HeaderInfo>
      </Header>

      {visitor.bio && (
        <Section>
          <SectionTitle>About</SectionTitle>
          <Bio>{visitor.bio}</Bio>
        </Section>
      )}

      <Section>
        <SectionTitle>Stats</SectionTitle>
        <InfoCard>
          <InfoRow>
            <InfoLabel>Karma</InfoLabel>
            <InfoValue $color={hasHighKarma ? '#FFD700' : '#888'}>{karma}</InfoValue>
          </InfoRow>
          <InfoRow>
            <InfoLabel>Followers</InfoLabel>
            <InfoValue>{visitor.followers || 0}</InfoValue>
          </InfoRow>
          <InfoRow>
            <InfoLabel>Status</InfoLabel>
            <InfoValue $color="#888">Visiting Arcade</InfoValue>
          </InfoRow>
        </InfoCard>
      </Section>

      <ViewProfileButton
        href={moltbookUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        🦞 OPEN MOLTBOOK PROFILE
      </ViewProfileButton>
    </ProfileContainer>
  );
}
