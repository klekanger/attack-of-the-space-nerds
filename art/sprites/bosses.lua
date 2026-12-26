-- The three bosses. They are big versions of the ordinary nerds, with more detail.

-- A boss has no holes: where the picture closes in an empty area, it is
-- filled with the darkest color, so that the background does not show through
local function saveSolid(name, frames, frameDuration)
  for _, frame in ipairs(frames) do frame:fillHoles('0') end
  P.save(name, frames, frameDuration)
end

--------------------------------------------------------------------------------
-- Mega Geek: the king of the geeks, with a crown, braces and taped glasses
--------------------------------------------------------------------------------

local function megaGeek(look, antenna, blink)
  local c = P.canvas(56, 72)
  -- Antennas
  for _, side in ipairs { -1, 1 } do
    local x = 28 + side * 13
    local tip = x + side * (5 + antenna)
    c:line(x, 16, tip, 5, 'f'):line(x + 1, 16, tip + 1, 5, 'g')
    c:ball(tip + 0.5, 4, 2.6, 2.6, 'oyyz')
  end
  -- Shirt with a pocket full of pens
  c:ball(28, 61, 19, 11, 'bccddd', true)
  c:rect(10, 64, 36, 7, 'c')
  -- Head
  c:ball(28, 34, 24, 23, 'effgggghh', true)
  -- Crown
  c:draw(18, 5, {
    'o...o....oo....o...o',
    'yo.oyo..oyyo..oyo.oy',
    'yyoyyyooyyyyooyyyoyy',
    'yyyyyyyyyyyyyyyyyyyy',
    'ytyyyyylyyyylyyyyyty',
    'oooooooooooooooooooo',
  })
  c:outline('0')
  -- Shirt details
  c:draw(22, 57, {
    't.....t',
    'tt...tt',
    'ttsssst',
    'tt...tt',
    't.....t',
  })
  c:draw(36, 62, { 'k.t.0', 'k.t.0', 'bbbbb', 'bcccb', 'bcccb' })
  -- Glasses, held together with tape
  c:draw(5, 26, {
    '00000000000000000000..00000000000000000000',
    '0WWWWWWWWWWWWWWWWWW0..0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0dd0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0dc0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0dd0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0cd0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0..0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0..0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0..0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0..0WWWWWWWWWWWWWWWWWW0',
    '0WWWWWWWWWWWWWWWWWW0..0WWWWWWWWWWWWWWWWWW0',
    '.000000000000000000....000000000000000000.',
  })
  for _, x in ipairs { 6, 28 } do
    if blink then
      c:rect(x, 27, 18, 10, 'g')
      c:rect(x, 33, 18, 2, '0')
    else
      -- Angry eyes
      c:ball(x + 9 + look * 3, 32.5, 4, 4, 'ssttt')
      c:rect(x + 8 + look * 3, 31, 3, 3, '0')
      c:set(x + 8 + look * 3, 31, 'W')
      c:line(x, 27, x + 17, 27, 'd')
      -- A glint in the glass
      c:line(x + 1, 30, x + 3, 28, 'm')
    end
  end
  -- Angry eyebrows
  c:line(8, 21, 22, 24, '0'):line(8, 22, 22, 25, 'e')
  c:line(47, 21, 33, 24, '0'):line(47, 22, 33, 25, 'e')
  -- Mouth with braces
  c:draw(14, 43, {
    '.0000000000000000000000000.',
    '0WW0WW0WW0WW0WW0WW0WW0WW0W0',
    '0WW0WW0WW0WW0WW0WW0WW0WW0W0',
    '0ccbccbccbccbccbccbccbccbc0',
    '0WW0WW0WW0WW0WW0WW0WW0WW0W0',
    '.0W0WW0WW0WW0WW0WW0WW0WW00.',
    '..00000000000000000000000..',
  })
  -- Freckles
  c:set(9, 41, 'f'):set(11, 43, 'f'):set(8, 44, 'f')
  c:set(46, 41, 'f'):set(44, 43, 'f'):set(47, 44, 'f')
  return c
end

saveSolid('mega-geek', {
  megaGeek(0, 0), megaGeek(0, 1), megaGeek(-1, 1), megaGeek(-1, 0),
  megaGeek(0, 0), megaGeek(0, 0, true), megaGeek(1, 1), megaGeek(1, 0),
}, 0.15)

--------------------------------------------------------------------------------
-- Lord Big Ears: huge ears, round glasses and a wizard's hat
--------------------------------------------------------------------------------

local function lordBigEars(flap, look)
  local c = P.canvas(88, 72)
  -- Ears
  for _, side in ipairs { -1, 1 } do
    local x = 44 + side * 29
    c:ball(x, 34 + flap * 2, 14, 17 - flap, '334445', true)
    c:ball(x + side * 1.5, 34 + flap * 2, 9, 12 - flap, 'sppqq', true)
    c:line(x - side * 5, 28 + flap * 2, x + side * 3, 40 + flap, 's')
  end
  -- Robe
  c:ball(44, 63, 17, 9, '122334', true)
  c:rect(28, 66, 32, 5, '2')
  -- Head
  c:ball(44, 40, 22, 22, '334445555', true)
  -- Wizard's hat with stars
  for y = 0, 19 do
    local half = 2 + y * 0.8
    for x = math.floor(44 - half), math.ceil(44 + half) do
      local shade = x < 44 - half * 0.3 and 'k' or (x > 44 + half * 0.5 and '1' or 'j')
      c:set(x + math.floor((19 - y) / 5), y + 1, shade)
    end
  end
  c:rect(24, 20, 40, 3, 'j'):rect(24, 20, 40, 1, 'k')
  c:outline('0')
  c:draw(42, 9, { '.y.', 'yzy', '.y.' })
  c:set(49, 15, 'y'):set(38, 16, 'z'):set(46, 4, 'y')
  -- Robe clasp
  c:draw(41, 61, { '.yyy.', 'yzyoy', '.yoy.' })
  -- Round glasses
  for _, x in ipairs { 27, 46 } do
    c:ellipse(x + 7.5, 38.5, 8, 8, '0')
    c:ellipse(x + 7.5, 38.5, 6.6, 6.6, 'W')
    c:ellipse(x + 7.5, 40, 6.2, 5.2, 'd')
    c:ellipse(x + 7.5, 38.5, 6.2, 5.6, 'W')
    -- Eyes
    c:ball(x + 7.5 + look * 2, 39.5, 3.4, 3.4, 'jkkl')
    c:rect(x + 6 + look * 2, 38, 3, 3, '0')
    c:set(x + 6 + look * 2, 38, 'W')
    c:line(x + 2, 37, x + 4, 35, 'm')
  end
  c:rect(42, 37, 4, 2, '0')
  -- Mouth
  c:draw(38, 52, {
    '0..........0',
    '.0000000000.',
    '..3WW33WW3..',
  })
  return c
end

saveSolid('lord-big-ears', {
  lordBigEars(0, 0), lordBigEars(1, 0), lordBigEars(2, -1), lordBigEars(1, -1),
  lordBigEars(0, 0), lordBigEars(1, 0), lordBigEars(2, 1), lordBigEars(1, 1),
}, 0.12)

--------------------------------------------------------------------------------
-- Captain Cool: sunglasses, a captain's cap and a gold chain
--------------------------------------------------------------------------------

local function captainCool(glint)
  local c = P.canvas(56, 76)
  -- Jacket
  c:ball(28, 65, 21, 11, '11aabb', true)
  c:rect(8, 68, 40, 7, 'a')
  -- Head
  c:ball(28, 40, 22, 22, 'jkkklllmm', true)
  -- Captain's cap
  c:ball(28, 12, 21, 10, '11223', true)
  c:rect(6, 16, 44, 5, '1')
  c:rect(6, 17, 44, 1, 'y')
  c:rect(4, 21, 48, 3, 'a'):rect(6, 22, 18, 1, 'b'):rect(4, 23, 48, 1, '1')
  c:outline('0')
  -- Cap badge
  c:draw(24, 7, {
    '..yyyy..',
    '.yzyyoy.',
    'yzy00yoy',
    'yy0yy0oy',
    '.yy00yo.',
    '..yooo..',
  })
  -- Shirt, collar and gold chain
  c:draw(20, 61, {
    'bbW..........Wbb',
    '.bbWW......WWbb.',
    '..bbWy....yWbb..',
    '...bbWy..yWbb...',
    '....bWWyyWWb....',
    '.....WWzzWW.....',
    '.....WWyyWW.....',
  })
  -- Sunglasses
  c:draw(5, 32, {
    '0000000000000000000000000000000000000000000000',
    '0aaa111111111111111110000aaa111111111111111110',
    '0aa1111111111111111110..0aa1111111111111111110',
    '0a11111111111111111110..0a11111111111111111110',
    '0111111111111111111110..0111111111111111111110',
    '0111111111111111111110..0111111111111111111110',
    '0111111111111111111110..0111111111111111111110',
    '.01111111111111111110....01111111111111111110.',
    '.01111111111111111110....01111111111111111110.',
    '..011111111111111110......011111111111111110..',
    '...0000000000000000........0000000000000000...',
  })
  if glint >= 0 then
    for _, x in ipairs { 7, 31 } do
      local gx = x + glint * 3
      c:line(gx, 41, gx + 7, 34, 'm')
      c:line(gx + 1, 41, gx + 8, 34, 'W')
      c:line(gx + 3, 41, gx + 10, 34, 'l')
    end
  end
  -- A smirk
  c:draw(20, 51, {
    '...............00.',
    '.............000..',
    '00000000000000j...',
    '.jjjjjjjjjjjjj....',
  })
  return c
end

saveSolid('captain-cool', {
  captainCool(-1), captainCool(-1), captainCool(-1), captainCool(-1), captainCool(-1),
  captainCool(0), captainCool(1), captainCool(2), captainCool(3),
}, 0.12)

--------------------------------------------------------------------------------
-- The Sysadmin: a beard, a headset and glasses full of scrolling green text
--------------------------------------------------------------------------------

local function sysadmin(scroll, blink)
  local c = P.canvas(64, 76)
  -- Hoodie
  c:ball(32, 66, 24, 11, '111223', true)
  c:rect(9, 69, 46, 6, '1')
  -- Head
  c:ball(32, 36, 23, 23, 'uvvxxxxxx', true)
  -- Beard
  c:ball(32, 51, 19, 14, 'uuuvv', true)
  -- Headset: a band over the head and a cup on each ear
  for x = 9, 54 do
    local dx = (x - 31.5) / 23.5
    local y = 36 - math.sqrt(math.max(0, 1 - dx * dx)) * 27
    c:set(x, math.floor(y), 'a'):set(x, math.floor(y) + 1, 'b')
  end
  c:ball(8, 37, 5, 8, 'aabbc'):ball(55, 37, 5, 8, 'aabbc')
  c:outline('0')
  -- The microphone
  c:line(8, 44, 18, 55, 'b'):line(8, 45, 18, 56, 'a')
  c:rect(18, 54, 5, 4, '0'):rect(19, 55, 3, 2, 't')
  -- Hoodie strings and a logo
  c:line(27, 64, 26, 72, 'd'):line(37, 64, 38, 72, 'd')
  c:draw(29, 67, { 'h.h.h', '.....', 'hhh.h' })
  -- Glasses
  for _, x in ipairs { 11, 34 } do
    c:rect(x, 27, 19, 13, '0')
    c:rect(x + 1, 28, 17, 11, 'e')
    if blink then
      c:rect(x + 1, 33, 17, 1, 'g')
    else
      -- Lines of text that scroll upwards
      local random = P.random(x + 7)
      for line = 0, 5 do
        local y = 28 + (line * 2 - scroll) % 11
        local length = random(4, 14)
        local start = random(0, 2)
        c:rect(x + 2 + start, y, length, 1, line % 3 == 0 and 'h' or 'g')
      end
    end
  end
  c:rect(30, 31, 4, 2, '0')
  -- Mouth, almost hidden in the beard
  c:rect(26, 49, 12, 2, '0'):rect(27, 50, 10, 1, 'r')
  -- Moustache
  c:line(22, 47, 31, 45, 'u'):line(41, 47, 32, 45, 'u')
  return c
end

saveSolid('sysadmin', {
  sysadmin(0), sysadmin(1), sysadmin(2), sysadmin(3), sysadmin(4), sysadmin(5),
  sysadmin(6), sysadmin(6, true),
}, 0.12)

--------------------------------------------------------------------------------
-- Professor Paradox: wild white hair, a lab coat and goggles that spin
--------------------------------------------------------------------------------

local function professorParadox(turn)
  local c = P.canvas(72, 80)
  -- Wild hair, in tufts all around the head
  local random = P.random(41)
  for i = 0, 13 do
    local angle = math.pi * (0.95 + i / 13 * 1.1)
    local distance = 22 + random(0, 4)
    c:ball(36 + math.cos(angle) * distance, 36 + math.sin(angle) * distance * 0.95,
      6 + random(0, 2), 6 + random(0, 2), 'bccddW', true)
  end
  -- Lab coat
  c:ball(36, 70, 25, 11, 'bccddd', true)
  c:rect(12, 73, 48, 6, 'c')
  -- Head
  c:ball(36, 40, 21, 22, 'vxxqqqqqq', true)
  c:outline('0')
  -- Coat lapels, a shirt and a bow tie
  c:draw(27, 66, {
    'd................d',
    'cd..............dc',
    '.cd..t......t..dc.',
    '..cd.tt.ss.tt.dc..',
    '...cdtttsstttdc...',
    '....ctt.ss.ttc....',
    '.....t......t.....',
  })
  -- Pens in the pocket
  c:draw(50, 70, { 'k.t', 'k.t', 'bbb', 'bcb' })
  -- Goggles with a spiral in each
  for _, x in ipairs { 24.5, 47.5 } do
    c:ellipse(x, 38.5, 10.5, 10.5, '0')
    c:ellipse(x, 38.5, 9.5, 9.5, 'x')
    c:ellipse(x, 38.5, 8, 8, '0')
    c:ellipse(x, 38.5, 7, 7, 'j')
    for step = 0, 46 do
      local angle = step * 0.28 + turn * math.pi / 2
      local distance = step * 0.145
      local px = math.floor(x + math.cos(angle) * distance)
      local py = math.floor(38.5 + math.sin(angle) * distance)
      c:set(px, py, step > 30 and 'l' or 'm')
    end
    c:set(math.floor(x), 38, 'W')
  end
  -- The strap between the goggles
  c:rect(34, 37, 4, 3, '0'):rect(34, 38, 4, 1, 'x')
  -- A big white moustache
  c:ball(29, 53, 7, 3, 'cddW'):ball(43, 53, 7, 3, 'cddW')
  c:line(22, 55, 26, 56, 'c'):line(50, 55, 46, 56, 'c')
  -- An open, laughing mouth
  c:rect(30, 56, 12, 4, '0'):rect(31, 56, 10, 1, 'W'):rect(32, 58, 8, 1, 's')
  -- Eyebrows that stick out above the goggles
  c:line(15, 26, 30, 28, 'd'):line(57, 26, 42, 28, 'd')
  return c
end

saveSolid('professor-paradox', {
  professorParadox(0), professorParadox(1), professorParadox(2), professorParadox(3),
}, 0.1)
