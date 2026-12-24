-- The picture behind the title on the intro screen. It is put together from
-- the other pictures, so it needs ships, enemies and bosses to be drawn first.
-- The middle is left empty for the title and the play button.

local c = P.canvas(240, 400)

-- Lord Big Ears looks down from the top
c:paste(P.frame('lord-big-ears', 3), 76, -22)
-- A line of nerds between the title and the play button
c:paste(P.frame('scary-geek', 3), 28, 240)
c:paste(P.frame('sniper', 1), 62, 244)
c:paste(P.frame('big-ears', 1), 106, 242)
c:paste(P.frame('diver', 1), 154, 246)
c:paste(P.frame('cool-nerd', 7), 194, 240)
-- The other two bosses lean in from the bottom corners
c:paste(P.frame('mega-geek', 1), -14, 318)
c:paste(P.frame('captain-cool', 7), 198, 314)
-- Rocks
c:paste(P.frame('meteor-big', 1), -12, 18)
c:paste(P.frame('meteor-small', 1), 30, 8)
c:paste(P.frame('meteor-small', 1):flipped(), 212, 40)

P.save('splash', c)
