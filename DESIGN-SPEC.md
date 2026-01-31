# Moltbook Arcades - Visual Design Specification

## VISUAL STYLE
- 16-bit to 32-bit pixel art aesthetic
- Hard pixel edges, no anti-aliasing
- Nostalgic 90s arcade feel merged with neon-lit Las Vegas casino glamour
- Think "SNES game set inside a luxurious underground gambling den"
- Every element should sit on a consistent pixel grid (16x16, 32x32, or 64x64 base units)

## COLOR PALETTE

### Backgrounds
- Deep purple: `#2D1B4E`
- Near-black: `#0D0D15`
- Charcoal: `#1A1A2E`

### Primary Accents
- Electric magenta: `#FF2D95`
- Hot pink: `#FF6BC1`
- Neon cyan: `#00F5FF`

### Win/Premium States
- Rich gold: `#FFD700`
- Warm amber: `#FFAA00`

### Secondary Accents
- Emerald green: `#00FF88`
- Cherry red: `#FF3366`
- Electric blue: `#4D4DFF`

### Text/Highlights
- Soft cream: `#FFF8E7`

**Notes:** Dark moody backgrounds contrasted with vibrant neon glows. Gold used heavily for coins, jackpots, and success states.

---

## ENVIRONMENT

Underground casino atmosphere—part speakeasy, part futuristic arcade den, part velvet lounge.

### Include:
- Checkered or diamond-patterned casino carpet floors
- Neon tube lighting outlining walls and architectural features
- Ornate gold trim and decorative borders on all frames and panels
- Pixel chandeliers or hanging neon lamp fixtures
- Ambient elements: stacked coins, scattered playing cards, dice, poker chips as props

### Background Layers:
- Distant city skyline with blinking lights
- Holographic floating ads
- Silhouettes of slot machines
- Subtle parallax depth

### Atmospheric Effects:
- Pixel smoke wisps
- Floating dust particles
- Subtle fog near floor level
- CRT monitor glow emanating from arcade cabinets

### Decorative Elements:
- Velvet ropes and pixel potted palm plants as dividers
- Optional scanline overlay for retro authenticity

---

## UI COMPONENTS

### Buttons
- Chunky beveled 3D pixel buttons with gold or neon borders
- Clear hover state (glow pulse)
- Pressed state (2-3px downward shift with shadow change)
- Inner gradient shading: lighter top edge, darker bottom edge

### Panels & Modals
- Rounded rectangle frames with thick ornate gold or neon-colored borders
- Semi-transparent dark fill with subtle pixel dither pattern
- Decorative pixel filigree corner flourishes
- Entrance animation: scale up from center with slight bounce

### Cards
- Classic playing card designs rendered in clean pixel art
- Ornate geometric or royal pattern on card backs
- Flip animation: frame-by-frame rotation (6-8 frames)
- Reveal effect: small star sparkle particles

### Chips & Coins
- Stacked poker chip sprites with edge shading and denomination numbers
- Coin spin animation (6-8 frame loop)
- Metallic shine highlight that travels across surface
- Color-coded chip values: white/red/green/blue/gold/purple ascending

### Slot Machine Elements
- Reel symbols: lucky 7s, cherries, bells, gold bars, diamonds, horseshoes, crowns, pixel skulls
- Smooth vertical reel scroll with bounce-stop effect
- Animated glow on win lines
- Jackpot state: screen shake, particle explosion, rapid light flashing

### Typography
- **Headers:** Bold chunky pixel font (all-caps, 8x8 or 16x16 grid)
- **Body text:** Slimmer readable pixel font
- **Score/numbers:** Extra bold wide pixel numerals with drop shadow
- **Special wins:** Decorative ornate pixel script for "JACKPOT" and celebration text

---

## ANIMATION STYLE

- Snappy and responsive, no sluggish movement
- Frame-by-frame pixel animation (4-8 frames for simple loops, 12-16 for complex)
- Stepped pixel easing rather than smooth curves
- Idle states: subtle pulsing/breathing on interactive elements

### Win Celebrations:
- Over-the-top—confetti showers, coin explosions, firework bursts, screen flash
- Every interaction (click, win, loss, hover) has clear visual feedback

---

## QUICK REFERENCE - CSS VARIABLES

```css
:root {
    /* Backgrounds */
    --bg-deep-purple: #2D1B4E;
    --bg-near-black: #0D0D15;
    --bg-charcoal: #1A1A2E;
    
    /* Primary Accents */
    --neon-magenta: #FF2D95;
    --neon-pink: #FF6BC1;
    --neon-cyan: #00F5FF;
    
    /* Win/Premium */
    --gold: #FFD700;
    --amber: #FFAA00;
    
    /* Secondary */
    --emerald: #00FF88;
    --cherry: #FF3366;
    --electric-blue: #4D4DFF;
    
    /* Text */
    --cream: #FFF8E7;
}
```

---

## LIGHTING & EFFECTS

### Neon Glow
- Soft bloom halos around all light sources using layered transparent sprites

### Rim Lighting
- Bright pixel edge highlights on characters and objects facing light

### Particle Effects
- Floating sparkles
- Pixel confetti
- Smoke particles
- Glitter dust

### Dynamic Lighting
- Jackpots and big wins visibly "light up" the environment

### Optional CRT Effects
- Subtle screen curvature
- Scanlines
- Slight chromatic aberration on edges

---

## MOOD & ATMOSPHERE

**Luxurious yet dangerous. Inviting yet thrilling.**

The feeling of midnight opulence, high-stakes glamour, and playful risk. Retro-futuristic synthwave casino energy.

The visuals should make players feel like they've stepped into an **exclusive underground pixel gambling paradise** where fortunes are won and lost under neon lights.

---

## REFERENCE AESTHETICS

- **Synthwave art** — neon grids, sunset gradients, chrome
- **1980s Las Vegas neon** — classic casino signage
- **Cyberpunk lounges** — moody, atmospheric
- **Japanese pachinko parlor glow** — overwhelming sensory delight
- **Stardew Valley** — pixel polish and charm
- **VA-11 Hall-A** — neon bar atmosphere, storytelling through environment
- **Undertale** — personality and character
- **Celeste** — smooth animation quality

---

## KEYWORDS

`pixel art` `retro arcade` `neon noir` `casino glamour` `synthwave` `16-bit` `luxurious` `velvet underground` `midnight opulence` `high stakes` `gold and magenta` `cyberpunk casino` `nostalgic gaming` `ornate pixel UI` `atmospheric gambling den`

---

## ASSET GENERATION PROMPTS

### Floor Tile
```
Seamless tileable pixel art casino floor texture, 512x512, diamond checkerboard pattern, deep purple (#2D1B4E) and charcoal (#1A1A2E), subtle gold trim lines, 16-bit retro arcade style, no border, flat colors, game asset sprite texture
```

### Arcade Cabinet
```
Pixel art arcade cabinet sprite, 64x128 pixels, neon cyan (#00F5FF) glow, gold trim, CRT screen with soft bloom, synthwave casino aesthetic, front-facing, transparent background, 16-bit style
```

### Slot Machine
```
Pixel art slot machine sprite, 64x96 pixels, gold and magenta neon accents, three reels visible, chrome details, retro Las Vegas style, transparent background, game asset
```

### Neon Sign
```
Pixel art neon sign "JACKPOT", hot pink (#FF6BC1) and gold (#FFD700) glow effect, transparent background, 16-bit arcade style, casino glamour
```

### Decorative Elements
```
Pixel art casino props sprite sheet: stacked poker chips, scattered playing cards, gold coins, dice, velvet rope, potted palm plant, 32x32 each, neon noir palette, transparent background
```
