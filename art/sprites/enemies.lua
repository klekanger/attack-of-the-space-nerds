-- The ordinary enemies. They all look down the screen, towards the player.

--------------------------------------------------------------------------------
-- Scary Geek: green, with thick glasses, buck teeth and two antennas
--------------------------------------------------------------------------------

local function scaryGeek(look, antenna, blink)
  local c = P.canvas(18, 24)
  -- Antennas
  c:line(5, 5, 3 - antenna, 2, 'f'):line(12, 5, 14 + antenna, 2, 'f')
  c:set(3 - antenna, 1, 'y'):set(14 + antenna, 1, 'y')
  -- Shirt
  c:ellipse(9, 20, 5.5, 3.6, 'd')
  c:rect(4, 21, 10, 2, 'c')
  -- Head
  c:ball(9, 11, 7.6, 7.2, 'ffgggh')
  c:outline('0')
  -- Bow tie
  c:draw(7, 19, { 't  t', 'tsst', 't  t' })
  -- Glasses
  c:draw(1, 8, {
    '0000000..0000000',
    '0WWWWW0000WWWWW0',
    '0WWWWW0gg0WWWWW0',
    '0WWWWW0gg0WWWWW0',
    '0000000ff0000000',
  })
  if blink then
    c:rect(2, 9, 5, 3, 'g'):rect(11, 9, 5, 3, 'g')
    c:rect(2, 11, 5, 1, '0'):rect(11, 11, 5, 1, '0')
  else
    c:rect(4 + look, 10, 2, 2, '0'):rect(12 + look, 10, 2, 2, '0')
  end
  -- Mouth with buck teeth
  c:draw(6, 14, { 'e0000e', ' eWWe ' })
  return c
end

P.save('scary-geek', {
  scaryGeek(0, 0), scaryGeek(0, 0), scaryGeek(-1, 1), scaryGeek(-1, 1),
  scaryGeek(0, 0), scaryGeek(0, 0, true), scaryGeek(1, -1), scaryGeek(1, -1),
}, 0.15)

--------------------------------------------------------------------------------
-- Big Ears: lilac, with round glasses and ears that flap
--------------------------------------------------------------------------------

local function bigEars(flap, look)
  local c = P.canvas(28, 22)
  -- Ears
  for _, side in ipairs { -1, 1 } do
    local x = 14 + side * 9.5
    c:ellipse(x, 8 + flap, 4.5, 5.5 - flap * 0.5, '4')
    c:ellipse(x + side * 0.5, 8 + flap, 2.6, 3.6 - flap * 0.5, 'p')
  end
  -- Head
  c:ball(14, 12, 7.4, 8, '344555')
  -- A tuft of hair
  c:line(13, 4, 12, 2, '3'):line(15, 4, 16, 1, '3'):line(14, 4, 14, 2, '3')
  c:outline('0')
  -- Round glasses
  for _, x in ipairs { 8, 15 } do
    c:draw(x, 8, {
      ' 000 ',
      '0WWW0',
      '0WWW0',
      '0WWW0',
      ' 000 ',
    })
    c:set(x + 2 + look, 10, '0')
  end
  c:set(13, 10, '0'):set(14, 10, '0')
  -- A small worried mouth
  c:draw(12, 16, { '3003' })
  return c
end

P.save('big-ears', {
  bigEars(0, 0), bigEars(1, 0), bigEars(2, -1), bigEars(1, -1),
  bigEars(0, 0), bigEars(1, 0), bigEars(2, 1), bigEars(1, 1),
}, 0.12)

--------------------------------------------------------------------------------
-- Cool Nerd: blue, with sunglasses, a quiff and a leather jacket
--------------------------------------------------------------------------------

local function coolNerd(glint)
  local c = P.canvas(18, 24)
  -- Jacket
  c:ellipse(9, 20.5, 6, 3.6, 'a')
  c:rect(3, 21, 12, 2, '1')
  -- Head
  c:ball(9, 12, 7, 7, 'kklllm')
  -- A quiff that leans to one side
  c:draw(3, 1, {
    '......3333..',
    '...3344443..',
    '.33445544332',
    '334455443322',
    '3344....3322',
    '32........22',
  })
  c:outline('0')
  -- Collar and shirt
  c:draw(6, 19, { 'bW  Wb', ' bWWb ', '  WW  ' })
  -- Sunglasses
  c:draw(1, 9, {
    '0000000000000000',
    '0aa1111001111110',
    '0a11111001111110',
    '.01111100111110.',
    '..00000..00000..',
  })
  if glint >= 0 then
    for _, x in ipairs { 2, 10 } do
      local gx = x + glint
      c:set(gx, 12, 'm'):set(gx + 1, 11, 'W'):set(gx + 2, 10, 'm')
    end
  end
  -- A smirk
  c:draw(7, 16, { '   0j', '000j ' })
  return c
end

P.save('cool-nerd', {
  coolNerd(-1), coolNerd(-1), coolNerd(-1), coolNerd(-1), coolNerd(-1),
  coolNerd(0), coolNerd(1), coolNerd(2), coolNerd(3),
}, 0.12)

--------------------------------------------------------------------------------
-- Diver: a fast red ship that dives at the player
--------------------------------------------------------------------------------

local diverHalf = {
  '..00........',
  '.0so0...0000',
  '.0so0..0bbcc',
  '.0st0.0bccdd',
  '0sstt0bccddd',
  '0stto0stttoo',
  '0sttt0sttooy',
  '.0stttsttjkl',
  '..0sttsttjkl',
  '...0sssttojk',
  '....00sstooj',
  '......0sstto',
  '.......0ssto',
  '........00st',
  '..........00',
}

local function diver(flame)
  local c = P.canvas(24, 17)
  c:draw(0, 2, diverHalf):mirror()
  c:recolorArea(13, 0, 11, 17, 'ts oy dc cb lk')
  -- Engine flames at the back
  for _, x in ipairs { 8, 14 } do
    c:rect(x, 3 - flame, 2, flame, 'y')
    c:rect(x, 3 - flame, 2, 1, 'o')
  end
  return c
end

P.save('diver', { diver(1), diver(2) }, 0.08)

--------------------------------------------------------------------------------
-- Sniper: a saucer with a gun underneath and lights that run around the rim
--------------------------------------------------------------------------------

local function sniper(lights)
  local c = P.canvas(24, 20)
  -- Glass dome with the pilot's eye
  c:ball(12, 7, 6.4, 6, 'kllmm')
  -- Saucer
  c:ball(12, 11, 11.5, 4.4, 'abbccd')
  c:rect(2, 12, 20, 1, 'a')
  -- Gun
  c:rect(11, 15, 2, 4, 'b')
  c:rect(10, 15, 4, 1, 'a')
  c:outline('0')
  c:set(11, 19, 't'):set(12, 19, 't')
  -- Pilot
  c:draw(9, 4, {
    '.gggg.',
    'gW0W0g',
    'gggggg',
  })
  c:set(8, 3, 'W'):set(7, 4, 'W')
  -- Lights
  for light = 0, 4 do
    local x = 3 + light * 4
    local on = (light + lights) % 3 == 0
    c:rect(x, 10, 2, 2, on and 'z' or 's')
  end
  return c
end

P.save('sniper', { sniper(0), sniper(1), sniper(2) }, 0.14)

--------------------------------------------------------------------------------
-- Meteors
--------------------------------------------------------------------------------

local function meteor(width, height, seed, craters)
  local random = P.random(seed)
  local c = P.canvas(width, height)
  local cx, cy = width / 2, height / 2
  local rx, ry = width / 2 - 1.5, height / 2 - 1.5
  -- A few waves make the edge uneven
  local waves = {}
  for wave = 1, 4 do
    waves[wave] = { amount = random() * 0.05 + 0.02, phase = random() * 6.28, count = wave + 1 }
  end
  local ramp = 'uuvvxx'
  for y = 0, height - 1 do
    for x = 0, width - 1 do
      local dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
      local angle = math.atan(dy, dx)
      local edge = 0.9
      for _, wave in ipairs(waves) do
        edge = edge + math.sin(angle * wave.count + wave.phase) * wave.amount
      end
      local distance = math.sqrt(dx * dx + dy * dy) / edge
      if distance <= 1 then
        local dz = math.sqrt(1 - distance * distance)
        local light = (-dx * 0.5 - dy * 0.6 + dz * 0.6) * 0.5 + 0.5
        local level = light * #ramp + (P.dither(x, y) - 0.5) * 1.2
        local shade = math.max(1, math.min(#ramp, math.floor(level) + 1))
        c:set(x, y, ramp:sub(shade, shade))
      end
    end
  end
  c:outline('0')
  -- Craters: a dark hole with a light lower edge
  for _ = 1, craters do
    local x = math.floor(cx + (random() - 0.5) * rx * 1.1)
    local y = math.floor(cy + (random() - 0.5) * ry * 1.1)
    local size = width > 20 and random(2, 3) or 1
    c:ellipse(x + 0.5, y + 1, size, size * 0.8, 'x')
    c:ellipse(x, y + 0.5, size, size * 0.8, 'u')
    c:ellipse(x + 0.3, y + 0.8, size * 0.6, size * 0.45, 'r')
  end
  return c
end

P.save('meteor-big', meteor(34, 28, 7, 5))
P.save('meteor-small', meteor(12, 12, 3, 1))

--------------------------------------------------------------------------------
-- What the enemies shoot: a glowing ball that pulses
--------------------------------------------------------------------------------

local function bomb(radius, spark)
  local c = P.canvas(14, 14)
  c:ellipse(7, 7, radius + 1.2, radius + 1.2, 's')
  c:ellipse(7, 7, radius, radius, 't')
  c:ellipse(7, 7, radius - 1.2, radius - 1.2, 'o')
  c:ellipse(6.5, 6.5, radius - 2.4, radius - 2.4, 'y')
  c:ellipse(6, 6, radius - 3.6, radius - 3.6, 'W')
  if spark then
    c:set(7, 0, 't'):set(6, 13, 't'):set(0, 6, 't'):set(13, 7, 't')
  end
  return c
end

P.save('enemy-bomb', { bomb(4.6), bomb(5.2), bomb(5.6, true), bomb(5.2) }, 0.08)
