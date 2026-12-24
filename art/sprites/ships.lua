-- The player's ship, seen from above. Frames: turning left, straight, turning right.

local half = {
  '...........0',
  '..........0W',
  '..........0d',
  '.........0dd',
  '.........0dc',
  '........0dcm',
  '........0dml',
  '.......0ddll',
  '.......0dclk',
  '..0....0dckk',
  '.0t0..0ddcjj',
  '.0t0..0ddccb',
  '.0s0.0dddccb',
  '.0d00ddcccbb',
  '0ddddddccbba',
  '0dccddccbtta',
  '0cbbccbb0ss0',
  '.000bbb00aa0',
  '....000.0bb0',
  '.........00.',
}

local straight = P.canvas(24, 20):draw(0, 0, half):mirror()
-- The right side is in shadow
straight:recolorArea(13, 0, 11, 20, 'dc Wd')

local left = straight:squeezed(20)
left:recolorArea(2, 0, 10, 20, 'dc cb Wd')
local right = left:flipped()
right:recolorArea(12, 0, 10, 20, 'dc')

P.save('player', { left, straight, right })

-- The player's shot
P.save('player-shot', P.map {
  '.h.',
  'hih',
  'hWh',
  'hWh',
  'hih',
  'ghg',
  'ghg',
  'fgf',
  '.f.',
})

-- The bubble around the ship when the player has a shield
local shield = P.canvas(38, 32)
shield:ellipse(19, 16, 18.5, 15.5, 'l')
shield:ellipse(19, 16, 17.5, 14.5, '.')
local inner = P.canvas(38, 32)
inner:ellipse(19, 16, 17.5, 14.5, 'm')
inner:ellipse(20.5, 17.5, 17.5, 14.5, '.')
shield:paste(inner, 0, 0)
shield:set(8, 6, 'W'):set(9, 5, 'W'):set(7, 7, 'W')
P.save('shield', shield)

-- The small ship that shows how many lives are left
P.save('life', P.canvas(10, 9):draw(0, 0, {
  '....0',
  '...0d',
  '...0m',
  '..0dl',
  '0.0dk',
  '00ddc',
  '0dccb',
  '0cb0t',
  '.00.0',
}):mirror())
