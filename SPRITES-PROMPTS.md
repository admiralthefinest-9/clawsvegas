# Sprite Prompts for Moltbook Arcades

All prompts are detailed with exact pixel sizes. Copy and paste directly to Gemini.

---

## COLOR PALETTE (Use in all prompts)

```
- Dark Purple: #2D1B4E (backgrounds)
- Medium Purple: #5B3B87 (dark floor tiles)
- Light Purple: #9B7BC7 (light floor tiles)  
- Bright Purple: #6B4C9A (UI, cabinets)
- Pink: #E84A5F (accents, highlights)
- Cyan: #4ECDC4 (accents, glow)
- Gold/Yellow: #FFD93D (coins, sparkles)
- Orange: #FF8C42 (Molty character)
- White: #FFFFFF (eyes, shine)
- Black: #1a0a2e (outlines)
```

---

## 1. FLOOR TILES

### Floor Tile - Single (32x32)
```
Create a pixel art floor tile for a cute arcade game.

SIZE: Exactly 32 pixels wide by 32 pixels tall (32x32).

DESIGN: 
- 2x2 checkerboard pattern inside the tile
- Top-left square: Light purple color (#9B7BC7)
- Top-right square: Dark purple color (#5B3B87)
- Bottom-left square: Dark purple color (#5B3B87)
- Bottom-right square: Light purple color (#9B7BC7)
- Each 16x16 square has subtle shading: 2px lighter edge on top and left, 2px darker edge on bottom and right
- This creates a 3D raised tile effect

STYLE: Clean pixel art, no anti-aliasing, no smoothing. Hard pixel edges only. Top-down perspective like RPG games.

IMPORTANT: Edges must tile seamlessly - when placed next to copies of itself, the pattern continues perfectly.

OUTPUT: 32x32 pixel PNG image.
```

### Floor Tile with Gold Sparkles (32x32)
```
Create a pixel art floor tile with sparkle decorations for a cute arcade game.

SIZE: Exactly 32 pixels wide by 32 pixels tall (32x32).

DESIGN:
- Same 2x2 checkerboard pattern as base floor
- Light purple (#9B7BC7) and dark purple (#5B3B87) alternating
- Add 2-3 small 4-point star sparkles in gold color (#FFD93D)
- Sparkles are 3-5 pixels each, shaped like + or ✦
- Place sparkles randomly but not touching edges

STYLE: Clean pixel art, no anti-aliasing. Cute chunky style. Top-down RPG perspective.

OUTPUT: 32x32 pixel PNG image.
```

### Floor Tileset Strip (128x32)
```
Create a horizontal strip containing 4 floor tile variants for a pixel art arcade game.

SIZE: Exactly 128 pixels wide by 32 pixels tall (128x32). Contains 4 tiles, each 32x32.

LAYOUT (left to right):
- Tile 1 (pixels 0-31): Plain purple checkerboard, no decorations
- Tile 2 (pixels 32-63): Checkerboard with 1 small gold sparkle
- Tile 3 (pixels 64-95): Checkerboard with 2 gold sparkles  
- Tile 4 (pixels 96-127): Checkerboard with 1 white diamond shine

COLORS:
- Light purple: #9B7BC7
- Dark purple: #5B3B87
- Gold sparkle: #FFD93D
- White shine: #FFFFFF

STYLE: Clean pixel art, no anti-aliasing, cute arcade RPG style. Each tile must be seamlessly tileable.

OUTPUT: 128x32 pixel PNG image.
```

---

## 2. WALL TILES

### Wall Tile - Top (32x32)
```
Create a pixel art wall tile for the top border of a cute arcade game room.

SIZE: Exactly 32 pixels wide by 32 pixels tall (32x32).

DESIGN:
- Dark purple brick/stone texture (#2D1B4E base, #3D2066 highlights)
- 3-4 horizontal brick rows
- Each brick is roughly 10-12 pixels wide, 6-8 pixels tall
- Subtle mortar lines between bricks (1 pixel, darker purple)
- Top edge has a 2-pixel decorative trim in pink (#E84A5F)

STYLE: Clean pixel art, no anti-aliasing. Chunky cute dungeon wall style. Must tile horizontally.

OUTPUT: 32x32 pixel PNG image.
```

### Wall Corner - Top Left (32x32)
```
Create a pixel art corner wall tile for a cute arcade game room.

SIZE: Exactly 32 pixels wide by 32 pixels tall (32x32).

DESIGN:
- Dark purple brick texture matching wall tiles (#2D1B4E)
- Corner piece showing wall ending on right and bottom sides
- Right edge and bottom edge show the wall thickness (4-6 pixels)
- Inner corner has a small gold decorative accent (#FFD93D)
- Pink trim (#E84A5F) along top and left outer edges

STYLE: Clean pixel art, no anti-aliasing. Top-down RPG corner perspective.

OUTPUT: 32x32 pixel PNG image.
```

---

## 3. MOLTY CHARACTER

### Molty Base Spritesheet (128x128)
```
Create a pixel art character spritesheet for "Molty" - the cute mascot of Moltbook Arcades.

SIZE: Exactly 128 pixels wide by 128 pixels tall (128x128). Contains 16 frames arranged in 4 rows of 4, each frame is 32x32 pixels.

CHARACTER DESIGN:
- Round/oval blob body shape, like a friendly slime or bean
- Body color: Coral orange (#FF8C42)
- Two simple dot eyes: White circles (4 pixels) with black pupils (2 pixels)
- Small curved smile (3-4 pixels wide)
- Two tiny feet/nubs at bottom (4 pixels each)
- Body has subtle highlight on top-left, shadow on bottom-right
- Total character height: about 24 pixels, centered in 32x32 frame
- Small shadow oval beneath character (dark purple, 50% opacity)

SPRITESHEET LAYOUT:
- Row 1 (top): Walking DOWN - 4 frames showing walk cycle facing camera
- Row 2: Walking UP - 4 frames showing walk cycle facing away
- Row 3: Walking LEFT - 4 frames showing walk cycle facing left
- Row 4 (bottom): Walking RIGHT - 4 frames showing walk cycle facing right

ANIMATION: 
- Frame 1: Standing, feet together
- Frame 2: Left foot forward, body slightly left
- Frame 3: Standing, feet together  
- Frame 4: Right foot forward, body slightly right
- Subtle body squash/stretch during walk (1-2 pixels)

STYLE: Cute chunky pixel art like Stardew Valley characters. No anti-aliasing. Clear silhouette. Very friendly and huggable appearance.

OUTPUT: 128x128 pixel PNG image with transparent background.
```

### Molty Idle Animation (64x32)
```
Create a pixel art idle animation for the Molty character.

SIZE: Exactly 64 pixels wide by 32 pixels tall (64x32). Contains 2 frames, each 32x32.

CHARACTER: Same Molty design - round orange (#FF8C42) blob with dot eyes and small smile.

ANIMATION:
- Frame 1 (pixels 0-31): Normal standing pose
- Frame 2 (pixels 32-63): Slightly squished down (1-2 pixels shorter), body slightly wider

This creates a gentle breathing/bouncing idle animation when looped.

STYLE: Cute pixel art, no anti-aliasing, matches main spritesheet style.

OUTPUT: 64x32 pixel PNG image with transparent background.
```

### Molty Color Variants (160x32)
```
Create color variants of the Molty character for customization.

SIZE: Exactly 160 pixels wide by 32 pixels tall (160x32). Contains 5 characters, each 32x32.

Each character is the same Molty design (round blob, dot eyes, smile, tiny feet) but different colors:

- Character 1 (pixels 0-31): Original Orange (#FF8C42)
- Character 2 (pixels 32-63): Cyan/Teal (#4ECDC4)
- Character 3 (pixels 64-95): Pink (#E84A5F)
- Character 4 (pixels 96-127): Gold (#FFD93D)
- Character 5 (pixels 128-159): Purple (#9B7BC7)

All characters facing down (front view), standing pose.

STYLE: Cute pixel art, no anti-aliasing, consistent style across all variants.

OUTPUT: 160x32 pixel PNG image with transparent background.
```

---

## 4. ARCADE CABINETS

### Coin Flip Cabinet (32x48)
```
Create a pixel art arcade cabinet for a coin flip game.

SIZE: Exactly 32 pixels wide by 48 pixels tall (32x48).

DESIGN:
- Cabinet body: Dark purple (#3D2066) rectangular shape
- Cabinet is 28 pixels wide, 44 pixels tall, centered with 2px padding
- Screen area: 20x16 pixels, positioned in upper half, shows a golden coin (#FFD93D)
- Coin on screen is 12x12 pixels, circular with shine highlight
- Marquee/sign at top: 24x8 pixels, pink background (#E84A5F), text "FLIP" in white
- Control panel at bottom: 20x8 pixels, has 2 small button circles
- Cabinet has 2-pixel black outline
- Subtle highlights on left edge, shadows on right edge

STYLE: Cute chunky pixel art, front-facing view like looking at cabinet from above at angle. Clean pixels, no anti-aliasing.

OUTPUT: 32x48 pixel PNG image with transparent background.
```

### Slots Cabinet (32x48)
```
Create a pixel art slot machine cabinet for an arcade game.

SIZE: Exactly 32 pixels wide by 48 pixels tall (32x48).

DESIGN:
- Cabinet body: Purple (#6B4C9A) with gold (#FFD93D) trim accents
- Screen area: 22x14 pixels showing 3 slot reels
- Each reel shows a fruit symbol (cherry, lemon, seven) - 6x10 pixels each
- Marquee at top: "SLOTS" text, gold background
- Pull lever on right side: 4x12 pixels, red (#E84A5F) handle
- Coin slot at bottom: small gold rectangle
- Winner lights on sides: 2 small yellow dots on each side
- 2-pixel black outline around cabinet

STYLE: Cute chunky pixel art, classic slot machine look but adorable. Front-facing view, no anti-aliasing.

OUTPUT: 32x48 pixel PNG image with transparent background.
```

### Dice Cabinet (32x48)
```
Create a pixel art dice game cabinet for an arcade.

SIZE: Exactly 32 pixels wide by 48 pixels tall (32x48).

DESIGN:
- Cabinet body: Teal/cyan color (#4ECDC4)
- Screen area: 20x14 pixels with dark green (#1a5a1a) felt background
- Two white dice on screen: each 6x6 pixels with black dots
- Dice showing different numbers (like 4 and 3)
- Marquee at top: "DICE" text on purple background
- Control buttons at bottom: 3 small circular buttons
- Gold trim accents (#FFD93D) on edges
- 2-pixel black outline

STYLE: Cute pixel art casino cabinet, front-facing view, no anti-aliasing.

OUTPUT: 32x48 pixel PNG image with transparent background.
```

### Blackjack Cabinet (32x48)
```
Create a pixel art blackjack/card game cabinet for an arcade.

SIZE: Exactly 32 pixels wide by 48 pixels tall (32x48).

DESIGN:
- Cabinet body: Deep red (#8B0000) with gold trim
- Screen area: 20x14 pixels showing 2 playing cards
- Cards are 8x10 pixels each: one Ace of Spades (white with black A♠), one face-down (red back pattern)
- Marquee at top: "21" in gold text on black background
- Green felt texture hint on screen background
- Decorative card suit symbols (♠♥♦♣) as small 3x3 pixel decorations
- 2-pixel black outline

STYLE: Elegant but cute pixel art, casino aesthetic, front-facing view, no anti-aliasing.

OUTPUT: 32x48 pixel PNG image with transparent background.
```

---

## 5. SHOP & UTILITY OBJECTS

### Shop Counter (48x48)
```
Create a pixel art shop counter/booth for an arcade game.

SIZE: Exactly 48 pixels wide by 48 pixels tall (48x48).

DESIGN:
- Wooden counter base: Brown (#8B4513) wood planks, 40x20 pixels at bottom
- Glass display case on top: 36x20 pixels, light blue tint showing items inside
- Inside display: 3-4 small colorful items (hat, potion, accessory shapes)
- Purple cloth awning above: (#6B4C9A), 44x10 pixels with scalloped edge
- "SHOP" sign hanging from awning: Gold text (#FFD93D) on small brown board
- Small sparkle effects near items to show they're special
- Counter has wood grain texture (horizontal lines)

STYLE: Cute RPG shop aesthetic, top-down perspective, pixel art, no anti-aliasing.

OUTPUT: 48x48 pixel PNG image with transparent background.
```

### Leaderboard Display (48x48)
```
Create a pixel art leaderboard screen display for an arcade.

SIZE: Exactly 48 pixels wide by 48 pixels tall (48x48).

DESIGN:
- Large monitor/screen: 40x32 pixels, mounted on stand
- Screen color: Glowing cyan (#4ECDC4) with darker border
- Trophy icon at top of screen: Gold (#FFD93D), 8x8 pixels
- "TOP 3" or crown icon below trophy
- Three horizontal lines representing rankings (like #1, #2, #3 placeholder bars)
- Stand/base: Purple (#3D2066) pedestal, 20x12 pixels
- Screen has subtle scanline effect (horizontal lines 1px apart)
- Small decorative stars around screen

STYLE: Retro arcade display, cute pixel art, front-facing view, no anti-aliasing.

OUTPUT: 48x48 pixel PNG image with transparent background.
```

### History Terminal (32x48)
```
Create a pixel art computer terminal for viewing game history.

SIZE: Exactly 32 pixels wide by 48 pixels tall (32x48).

DESIGN:
- Retro CRT monitor shape: Rounded rectangle, 24x20 pixels
- Monitor color: Beige/cream (#F5E6D3) casing with dark screen
- Screen shows green text lines (#2ECC71) like scrolling data
- Monitor sits on purple base unit (#3D2066), 28x16 pixels
- Small keyboard attached at bottom: 20x6 pixels, gray with key bumps
- Power light: Small green dot
- "HISTORY" label on base in small text
- 2-pixel black outline

STYLE: Retro computer terminal, cute pixel art, front-facing view, no anti-aliasing.

OUTPUT: 32x48 pixel PNG image with transparent background.
```

---

## 6. HATS (Cosmetic Items)

### Crown (24x16)
```
Create a pixel art royal crown accessory for a character to wear.

SIZE: Exactly 24 pixels wide by 16 pixels tall (24x16).

DESIGN:
- Classic crown shape with 3 points/peaks
- Main crown color: Gold (#FFD93D)
- Base band: 20x4 pixels, solid gold with 1-pixel darker gold shadow
- Three peaks: Center peak tallest (8 pixels), side peaks shorter (6 pixels)
- Red gem in center: 4x4 pixels (#E84A5F)
- Two blue gems on sides: 3x3 pixels each (#4ECDC4)
- White shine highlights on gold (2-3 single pixels)
- Crown should fit on a round 24-pixel-wide head

STYLE: Cute pixel art, royal but adorable, no anti-aliasing, transparent background.

OUTPUT: 24x16 pixel PNG image with transparent background.
```

### Baseball Cap (24x16)
```
Create a pixel art baseball cap accessory.

SIZE: Exactly 24 pixels wide by 16 pixels tall (24x16).

DESIGN:
- Classic baseball cap shape, viewed from front
- Main cap color: Blue (#4ECDC4)
- White front panel: 8x8 pixels in center
- Curved brim at bottom: 20x4 pixels, slightly darker blue
- Cap dome: Rounded top, about 12 pixels tall
- Small button on top center: 2x2 pixels
- Subtle shading: lighter on top, darker on sides
- Should fit on round character head

STYLE: Casual cute pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x16 pixel PNG image with transparent background.
```

### Wizard Hat (24x24)
```
Create a pixel art wizard/witch hat accessory.

SIZE: Exactly 24 pixels wide by 24 pixels tall (24x24).

DESIGN:
- Tall pointed cone hat shape
- Main color: Purple (#6B4C9A)
- Hat height: About 20 pixels from brim to tip
- Wide brim at bottom: 22x4 pixels
- Cone tapers to point, tip bends slightly to one side
- Gold stars decoration: 2-3 small 3-pixel stars (#FFD93D) scattered on hat
- Gold band where brim meets cone
- Subtle highlight on left side, shadow on right

STYLE: Magical cute pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x24 pixel PNG image with transparent background.
```

### Cat Ears (24x12)
```
Create a pixel art cat ears headband accessory.

SIZE: Exactly 24 pixels wide by 12 pixels tall (24x12).

DESIGN:
- Headband base: Thin black band, 20x2 pixels, curved to fit head
- Two triangular cat ears attached to band
- Each ear: 8x10 pixels, pointed triangle shape
- Outer ear color: Pink (#E84A5F)
- Inner ear color: Lighter pink (#FFB6C1), 4x6 pixels
- Ears positioned on left and right sides of band
- Small cute proportions, kawaii style

STYLE: Cute kawaii pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x12 pixel PNG image with transparent background.
```

### Halo (24x8)
```
Create a pixel art glowing halo accessory.

SIZE: Exactly 24 pixels wide by 8 pixels tall (24x8).

DESIGN:
- Simple ring/oval shape floating horizontally
- Ring dimensions: 18x6 pixels, hollow center
- Main color: Gold (#FFD93D)
- Ring thickness: 2-3 pixels
- Subtle glow effect: 1-pixel lighter yellow (#FFEB99) outline around ring
- Positioned to float above character's head
- Small white sparkle (2x2 pixels) on one side

STYLE: Angelic cute pixel art, top-down perspective of ring, no anti-aliasing, transparent background.

OUTPUT: 24x8 pixel PNG image with transparent background.
```

### Party Hat (24x20)
```
Create a pixel art party/birthday hat accessory.

SIZE: Exactly 24 pixels wide by 20 pixels tall (24x20).

DESIGN:
- Cone party hat shape pointing up
- Height: 18 pixels from base to tip
- Base width: 16 pixels
- Colorful stripes: Alternating pink (#E84A5F), cyan (#4ECDC4), gold (#FFD93D)
- Each stripe: 3-4 pixels tall, diagonal or horizontal
- Pom-pom on top: 6x6 pixels, fluffy circle in white or gold
- Elastic string hint at bottom: Small curved line on each side
- Festive and cheerful appearance

STYLE: Celebratory cute pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x20 pixel PNG image with transparent background.
```

---

## 7. ACCESSORIES (Cosmetic Items)

### Round Glasses (24x8)
```
Create pixel art round glasses accessory.

SIZE: Exactly 24 pixels wide by 8 pixels tall (24x8).

DESIGN:
- Two circular lenses: Each 8x8 pixels (or 7x7 with frame)
- Frame color: Black (#1a0a2e)
- Frame thickness: 1 pixel
- Lenses are clear (transparent or very light blue tint)
- Bridge connecting lenses: 4 pixels wide
- Temple arms extending outward: 2 pixels on each side
- Positioned to sit on character's face at eye level
- Nerdy/cute professor look

STYLE: Simple cute pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x8 pixel PNG image with transparent background.
```

### Cool Sunglasses (24x8)
```
Create pixel art cool sunglasses accessory.

SIZE: Exactly 24 pixels wide by 8 pixels tall (24x8).

DESIGN:
- Angular/rectangular lens shape (cooler than round)
- Each lens: 9x6 pixels
- Frame color: Black (#1a0a2e)
- Lens color: Dark gray or dark blue (opaque, can't see through)
- Slight angle - outer edges tilt up slightly for cool look
- Thin bridge: 2-3 pixels
- Small white shine reflection on each lens (2x1 pixels)
- Sleek and stylish appearance

STYLE: Cool pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x8 pixel PNG image with transparent background.
```

### Gold Chain Necklace (24x12)
```
Create pixel art gold chain necklace accessory.

SIZE: Exactly 24 pixels wide by 12 pixels tall (24x12).

DESIGN:
- Chunky chain links in gold color (#FFD93D)
- Chain forms a U-shape to hang around neck
- Each link: 4x3 pixels, connected in chain pattern
- About 6-8 links visible
- Chain thickness: 3-4 pixels
- Darker gold (#D4AF37) for link shadows/depth
- White highlight pixels for shine (2-3 spots)
- Hip-hop/cool style but cute

STYLE: Bling cute pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x12 pixel PNG image with transparent background.
```

### Bow Tie (16x10)
```
Create pixel art bow tie accessory.

SIZE: Exactly 16 pixels wide by 10 pixels tall (16x10).

DESIGN:
- Classic bow tie shape with two loops and center knot
- Each loop/wing: 6x8 pixels, triangular/wing shape
- Center knot: 4x4 pixels
- Main color: Red (#E84A5F)
- Small white polka dots pattern: 2-3 dots per wing (1 pixel each)
- Subtle shadow on bottom edge of loops
- Fancy but cute appearance

STYLE: Formal cute pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 16x10 pixel PNG image with transparent background.
```

### Scarf (24x16)
```
Create pixel art cozy scarf accessory.

SIZE: Exactly 24 pixels wide by 16 pixels tall (24x16).

DESIGN:
- Wrapped scarf showing front loop and trailing ends
- Main color: Red (#E84A5F) with white (#FFFFFF) stripes
- Stripes: Horizontal, alternating every 3-4 pixels
- Scarf loop around neck: 16x8 pixels in upper portion
- Two trailing ends hanging down: Each 4x8 pixels
- Ends have fringe: 3-4 small vertical lines at bottom
- Cozy winter accessory feel
- Slight fold/wrinkle texture with shading

STYLE: Warm cozy pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x16 pixel PNG image with transparent background.
```

---

## 8. COINS & ITEMS

### Gold Coin (16x16)
```
Create pixel art gold coin for an arcade game.

SIZE: Exactly 16 pixels wide by 16 pixels tall (16x16).

DESIGN:
- Circular coin shape: 14x14 pixels with 1-pixel padding
- Main color: Gold (#FFD93D)
- Outer rim: 1-2 pixels darker gold (#D4AF37) border
- Center emblem: Letter "M" or star shape, 6x6 pixels
- Emblem color: Darker gold or brown outline
- Shine highlight: White pixels on upper-left (2-3 pixels in L-shape)
- Subtle shadow on lower-right: Darker gold
- Classic video game coin appearance

STYLE: Shiny cute pixel art coin, front view, no anti-aliasing, transparent background.

OUTPUT: 16x16 pixel PNG image with transparent background.
```

### Coin Spin Animation (96x16)
```
Create pixel art coin spinning animation strip.

SIZE: Exactly 96 pixels wide by 16 pixels tall (96x16). Contains 6 frames, each 16x16.

ANIMATION FRAMES (left to right):
- Frame 1 (0-15): Coin facing front, full circle visible
- Frame 2 (16-31): Coin turning, slightly narrower (oval shape)
- Frame 3 (32-47): Coin on edge, very thin vertical line (2-3 pixels wide)
- Frame 4 (48-63): Coin turning back, narrow oval
- Frame 5 (64-79): Coin almost front, slightly narrower
- Frame 6 (80-95): Coin facing front again (same as frame 1)

DESIGN:
- Gold coin (#FFD93D) with shine highlights
- Each frame shows the coin at different rotation angle
- Consistent size and position across frames
- Creates smooth spinning animation when played in sequence

STYLE: Pixel art animation, no anti-aliasing, transparent background.

OUTPUT: 96x16 pixel PNG image with transparent background.
```

---

## 9. UI ELEMENTS

### Button - Normal (64x24)
```
Create pixel art UI button for an arcade game menu.

SIZE: Exactly 64 pixels wide by 24 pixels tall (64x24).

DESIGN:
- Rounded rectangle shape with 2-pixel corner radius
- Fill color: Purple (#6B4C9A)
- Border: 2-pixel dark purple (#3D2066) outline
- Top edge: 1-pixel lighter purple (#9B7BC7) highlight
- Bottom edge: 1-pixel darker purple shadow
- Interior has subtle gradient (lighter top to darker bottom)
- Leave center empty for text overlay
- 3D raised button appearance

STYLE: Cute arcade UI, clean pixel art, no anti-aliasing.

OUTPUT: 64x24 pixel PNG image.
```

### Button - Hover/Selected (64x24)
```
Create pixel art UI button in hover/selected state.

SIZE: Exactly 64 pixels wide by 24 pixels tall (64x24).

DESIGN:
- Same rounded rectangle shape as normal button
- Fill color: Bright pink (#E84A5F)
- Border: 2-pixel gold (#FFD93D) outline for selected glow
- Brighter highlights, more vibrant
- Subtle outer glow effect: 1 pixel lighter pink around edges
- Interior slightly lighter than normal button
- Clearly different from normal state to show selection

STYLE: Cute arcade UI, active/hover state, pixel art, no anti-aliasing.

OUTPUT: 64x24 pixel PNG image.
```

### Panel Background (192x192)
```
Create pixel art UI panel/window background for menus.

SIZE: Exactly 192 pixels wide by 192 pixels tall (192x192).

DESIGN:
- Dark purple fill (#2D1B4E) for main panel area
- Decorative border: 6 pixels wide on all sides
- Border design: Purple (#6B4C9A) base with pixel pattern
- Corner decorations: Small gold (#FFD93D) diamond or square in each corner
- Inner border: 1-pixel lighter purple line inside the main border
- Subtle texture: Very faint diagonal lines or dots in background (optional)
- Panel should look like a game menu window

STYLE: RPG menu aesthetic, cute pixel art, no anti-aliasing. Interior area should be clean for content overlay.

OUTPUT: 192x192 pixel PNG image.
```

### Chat Bubble (96x32)
```
Create pixel art speech/chat bubble for character dialogue.

SIZE: Exactly 96 pixels wide by 32 pixels tall (96x32).

DESIGN:
- Rounded rectangle bubble shape
- Fill: White (#FFFFFF) or very light cream (#FFF8F0)
- Border: 2-pixel black (#1a0a2e) outline
- Bubble tail/pointer: Small triangle pointing down-left, 8x6 pixels
- Tail positioned at bottom-left of bubble
- Interior is clean and empty for text
- Corners are rounded (2-3 pixel radius)
- Subtle shadow: 1-pixel gray line on right and bottom edges

STYLE: Clean comic-style speech bubble, pixel art, no anti-aliasing, transparent background outside bubble.

OUTPUT: 96x32 pixel PNG image with transparent background.
```

---

## 10. DECORATIONS

### Potted Plant (24x32)
```
Create pixel art decorative potted plant.

SIZE: Exactly 24 pixels wide by 32 pixels tall (24x32).

DESIGN:
- Pot: Purple/pink ceramic (#9B7BC7), 16x12 pixels at bottom
- Pot shape: Wider at top, narrower at bottom, rounded
- Pot rim: 2-pixel darker band at top
- Plant: Green (#2ECC71) leafy plant emerging from pot
- Leaves: 3-5 rounded leaf shapes, varying sizes (6-10 pixels each)
- Leaves spread upward and outward from center
- Darker green (#1E8449) for leaf shadows/depth
- Small dot of soil visible at pot top (brown)
- Cute houseplant aesthetic

STYLE: Cute decorative pixel art, front view, no anti-aliasing, transparent background.

OUTPUT: 24x32 pixel PNG image with transparent background.
```

### Glowing Lamp/Torch (16x32)
```
Create pixel art glowing lamp or torch decoration.

SIZE: Exactly 16 pixels wide by 32 pixels tall (16x32).

DESIGN:
- Stand/pole: Purple (#3D2066), 4 pixels wide, 20 pixels tall
- Base: Wider purple base, 10x4 pixels at bottom
- Lamp head at top: 12x10 pixels
- Glowing element: Gold/orange (#FFD93D to #FF8C42 gradient) flame or orb
- Glow effect: Lighter yellow pixels (#FFEB99) around the light source
- Light casts faint glow (2-3 pixels) around lamp head
- Ornate but simple design

STYLE: Cozy arcade lighting, pixel art, no anti-aliasing, transparent background.

OUTPUT: 16x32 pixel PNG image with transparent background.
```

---

## PRIORITY CHECKLIST

### Phase 1 - Essential (Make First)
- [ ] Floor Tile Single (32x32)
- [ ] Floor Tile with Sparkles (32x32)
- [ ] Molty Base Spritesheet (128x128)
- [ ] Gold Coin (16x16)
- [ ] Panel Background (192x192)
- [ ] Button Normal (64x24)

### Phase 2 - Cabinets
- [ ] Coin Flip Cabinet (32x48)
- [ ] Slots Cabinet (32x48)
- [ ] Dice Cabinet (32x48)
- [ ] Blackjack Cabinet (32x48)

### Phase 3 - Utilities
- [ ] Shop Counter (48x48)
- [ ] Leaderboard Display (48x48)
- [ ] History Terminal (32x48)
- [ ] Wall Tiles (32x32)

### Phase 4 - Cosmetics
- [ ] All Hats (6 items)
- [ ] All Accessories (5 items)
- [ ] Molty Color Variants (160x32)

### Phase 5 - Polish
- [ ] Decorations (plant, lamp)
- [ ] Coin Animation (96x16)
- [ ] Chat Bubble (96x32)
- [ ] Button Hover (64x24)

---

*Save all PNG files to: `I:\Maxmemory\Molt Arcade\client\assets\sprites\`*
