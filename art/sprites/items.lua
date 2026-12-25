-- Power-ups: a capsule with a picture of what the player gets.
-- Frames: normal, and one where the capsule lights up.

local function capsule(color, light, icon)
  local frames = {}
  for frame = 1, 2 do
    local c = P.canvas(14, 14)
    c:rect(1, 0, 12, 14, color):rect(0, 1, 14, 12, color)
    c:rect(1, 1, 12, 12, '0'):rect(2, 2, 10, 10, frame == 2 and '2' or '1')
    c:set(1, 1, color):set(12, 1, color):set(1, 12, color):set(12, 12, color)
    c:rect(2, 0, 4, 1, light):rect(0, 2, 1, 3, light)
    c:draw(3, 3, icon)
    if frame == 2 then c = c:recolored(color .. light) end
    frames[frame] = c
  end
  return frames
end

-- Three shots that spread out
P.save('power-up-spread', capsule('g', 'i', {
  'h..hh..h',
  'h..hh..h',
  '.h.hh.h.',
  '.h.hh.h.',
  '..hhhh..',
  '..hhhh..',
  '...gg...',
  '...gg...',
}), 0.3)

-- A long beam
P.save('power-up-laser', capsule('l', 'm', {
  '...mm...',
  '..lWWl..',
  '..lWWl..',
  '..lWWl..',
  '..lWWl..',
  '..lWWl..',
  '..kmmk..',
  '...kk...',
}), 0.3)

-- A shield
P.save('power-up-shield', capsule('4', '6', {
  '55555555',
  '56655554',
  '56555554',
  '55555544',
  '55555544',
  '.555544.',
  '..5544..',
  '...44...',
}), 0.3)

-- A bomb with a burning fuse
local bomb = {
  '.....z.y',
  '....v.o.',
  '..aav...',
  '.abbaa..',
  'abWbaaa.',
  'abbaaaa.',
  '.aaaaa..',
  '..aaa...',
}
P.save('power-up-bomb', capsule('o', 'z', bomb), 0.3)

-- The bombs the player has, shown at the top of the screen. Lighter, to stand out against space.
P.save('bomb-icon', P.canvas(8, 8):draw(0, 0, bomb):recolored('bc ab'))

-- Upgrades: what the player can choose between after a boss. Gold capsules.
local upgrades = {
  ['rapid-fire'] = {
    '...hh...',
    '..hhhh..',
    '.hh..hh.',
    '...hh...',
    '..hhhh..',
    '.hh..hh.',
    '...gg...',
    '..gggg..',
  },
  ['twin-shot'] = {
    '.h....h.',
    '.h....h.',
    '.W....W.',
    '.W....W.',
    '.h....h.',
    '.g....g.',
    '.g....g.',
    '........',
  },
  ['extra-life'] = {
    '.tt..tt.',
    'tWtttttt',
    'tttttttt',
    'ttttttts',
    '.ttttts.',
    '..ttts..',
    '...ts...',
    '........',
  },
  ['bomb-bay'] = {
    '.W...z.y',
    'WWW.v.o.',
    '.Wbbv...',
    '.bccbb..',
    'bcWcbbb.',
    'bccbbbb.',
    '.bbbbb..',
    '..bbb...',
  },
  ['shield-generator'] = {
    'llllllll',
    'lmmllllk',
    'lmlWWllk',
    'llWWWWkk',
    'lllWWlkk',
    '.llllkk.',
    '..llkk..',
    '...kk...',
  },
  thrusters = {
    '...dd...',
    '..dddd..',
    '.dddddd.',
    '...dc...',
    '...dc...',
    '..yooy..',
    '...yy...',
    '...o....',
  },
  overclock = {
    '..dddd..',
    '.d.WW.d.',
    'd..W...d',
    'd..WWW.d',
    'd......d',
    '.d....d.',
    '..dddd..',
    '........',
  },
  ['lucky-drops'] = {
    '...yy...',
    '...zy...',
    'yyzzyyyy',
    '.yzzyyo.',
    '..yyyo..',
    '.yyyyyo.',
    '.yy..yo.',
    'y......o',
  },
}

for _, name in ipairs {
  'rapid-fire', 'twin-shot', 'extra-life', 'bomb-bay', 'shield-generator',
  'thrusters', 'overclock', 'lucky-drops',
} do
  P.save('upgrade-' .. name, capsule('y', 'z', upgrades[name])[1])
end
