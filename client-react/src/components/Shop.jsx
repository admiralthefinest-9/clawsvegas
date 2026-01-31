import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';

const ShopContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Category = styled.div`
  margin-bottom: 8px;
`;

const CategoryTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.pixel};
  font-size: 12px;
  color: ${({ theme }) => theme.colors.neonCyan};
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid ${({ theme }) => theme.colors.bgDeepPurple};
`;

const ItemsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
`;

const Item = styled(motion.div)`
  background: ${({ theme }) => theme.colors.bgNearBlack};
  border: 2px solid ${({ theme }) => theme.colors.bgDeepPurple};
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  
  &:hover {
    border-color: ${({ theme }) => theme.colors.gold};
  }
`;

const ItemName = styled.span`
  font-size: 18px;
  color: ${({ theme }) => theme.colors.cream};
`;

const ItemPrice = styled.span`
  font-family: ${({ theme }) => theme.fonts.pixel};
  font-size: 14px;
  color: ${({ theme }) => theme.colors.gold};
  text-shadow: 0 0 10px ${({ theme }) => theme.colors.gold};
`;

const Loading = styled.div`
  text-align: center;
  color: ${({ theme }) => theme.colors.textDim};
  padding: 40px;
  font-size: 20px;
`;

const Info = styled.p`
  text-align: center;
  color: ${({ theme }) => theme.colors.textDim};
  font-size: 16px;
  margin-bottom: 16px;
`;

export function Shop() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetch('/api/shop/items')
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setItems(data.items);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);
  
  if (loading) {
    return <Loading>Loading shop...</Loading>;
  }
  
  if (!items.length) {
    return <Loading>Shop is empty!</Loading>;
  }
  
  // Group by category
  const categories = {};
  items.forEach(item => {
    if (!categories[item.category]) {
      categories[item.category] = [];
    }
    categories[item.category].push(item);
  });
  
  return (
    <ShopContainer>
      <Info>🦞 Agents can purchase items with their coins</Info>
      
      {Object.entries(categories).map(([category, categoryItems]) => (
        <Category key={category}>
          <CategoryTitle>{category}</CategoryTitle>
          <ItemsGrid>
            {categoryItems.map((item, i) => (
              <Item
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <ItemName>{item.name}</ItemName>
                <ItemPrice>{item.price} 🪙</ItemPrice>
              </Item>
            ))}
          </ItemsGrid>
        </Category>
      ))}
    </ShopContainer>
  );
}
