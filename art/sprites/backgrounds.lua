-- The backgrounds: one picture of space for each world, and a layer of stars
-- that scrolls faster on top of them. They are two screens tall, and the top
-- edge fits the bottom edge so that they can repeat.

local WIDTH, HEIGHT = 240, 800

local noise = P.noise

-- Clouds: three layers of noise on top of each other, bent by a fourth so
-- that they are not round blobs
local function clouds(seed)
  local a, b, c = noise(seed, 3, 10), noise(seed + 1, 6, 20), noise(seed + 2, 12, 40)
  local bendX, bendY = noise(seed + 3, 2, 6), noise(seed + 4, 2, 6)
  return function(x, y)
    local u, v = x / WIDTH, y / HEIGHT
    local du = (bendX(u * 2, v * 6) - 0.5) * 0.5
    local dv = (bendY(u * 2, v * 6) - 0.5) * 0.15
    u, v = u + du, v + dv
    return a(u * 3, v * 10) * 0.5 + b(u * 6, v * 20) * 0.3 + c(u * 12, v * 40) * 0.2
  end
end

local function stars(c, random, count, shades)
  for _ = 1, count do
    local shade = random(1, #shades)
    c:set(random(0, WIDTH - 1), random(0, HEIGHT - 1), shades:sub(shade, shade))
  end
end

-- Fills the canvas with a nebula. `ramp` goes from empty space to the
-- brightest part of the cloud, `from` and `to` say how much of the noise
-- that is cloud.
local function nebula(c, seed, ramp, from, to)
  local cloud = clouds(seed)
  for y = 0, HEIGHT - 1 do
    for x = 0, WIDTH - 1 do
      local amount = (cloud(x, y) - from) / (to - from)
      if amount > 0 then
        local level = math.min(amount, 0.999) * (#ramp - 1) + P.dither(x, y)
        local shade = math.min(#ramp, math.floor(level) + 1)
        if shade > 1 or ramp:sub(1, 1) ~= ' ' then
          local ch = ramp:sub(shade, shade)
          if ch ~= ' ' then c:set(x, y, ch) end
        end
      end
    end
  end
end

local function planet(c, cx, cy, radius, ramp, ring)
  if ring then
    c:ellipse(cx, cy, radius * 1.9, radius * 0.5, ring)
    c:ellipse(cx, cy, radius * 1.5, radius * 0.34, '0')
  end
  c:ball(cx, cy, radius, radius, ramp, true)
  if ring then
    -- The front of the ring goes across the planet
    for x = math.floor(cx - radius * 1.9), math.ceil(cx + radius * 1.9) do
      local dx = (x + 0.5 - cx) / (radius * 1.9)
      if math.abs(dx) < 1 then
        local y = cy + math.sqrt(1 - dx * dx) * radius * 0.42
        c:set(x, math.floor(y), ring):set(x, math.floor(y) + 1, ring)
      end
    end
  end
end

-- World 1, The Geek Belt: purple clouds and a planet with a ring
do
  local random = P.random(11)
  local c = P.canvas(WIDTH, HEIGHT)
  c:rect(0, 0, WIDTH, HEIGHT, '0')
  nebula(c, 21, ' 1111223', 0.5, 0.74)
  stars(c, random, 420, '2223334a')
  stars(c, random, 60, '45b')
  planet(c, 182, 610, 22, '1223', '2')
  planet(c, 40, 170, 7, '12a')
  P.save('background-geek-belt', c)
end

-- World 2, Nerd Nebula: blue clouds with pink in them
do
  local random = P.random(12)
  local c = P.canvas(WIDTH, HEIGHT)
  c:rect(0, 0, WIDTH, HEIGHT, '0')
  nebula(c, 53, ' 11112jj', 0.5, 0.74)
  stars(c, random, 420, '222j33ka')
  stars(c, random, 60, 'l5b')
  planet(c, 58, 520, 15, '1jjk')
  P.save('background-nerd-nebula', c)
end

-- World 3, The Mothership: red clouds and a dying sun
do
  local random = P.random(13)
  local c = P.canvas(WIDTH, HEIGHT)
  c:rect(0, 0, WIDTH, HEIGHT, '0')
  nebula(c, 87, ' 11112rr', 0.5, 0.74)
  stars(c, random, 380, '222r33a')
  stars(c, random, 50, 's5b')
  planet(c, 190, 250, 26, '11rrs', 'r')
  planet(c, 50, 660, 9, '1ru')
  P.save('background-mothership', c)
end

-- World 4, The Server Farm: green clouds and a planet covered in lights
do
  local random = P.random(14)
  local c = P.canvas(WIDTH, HEIGHT)
  c:rect(0, 0, WIDTH, HEIGHT, '0')
  nebula(c, 131, ' 11112ee', 0.5, 0.74)
  stars(c, random, 400, '222e33fa')
  stars(c, random, 50, 'g5b')
  planet(c, 60, 300, 24, '11eef', 'e')
  -- The lights of the server halls on the planet
  for _ = 1, 26 do
    local x, y = random(42, 78), random(282, 318)
    if (x - 60) ^ 2 + (y - 300) ^ 2 < 21 ^ 2 then c:set(x, y, random(0, 3) == 0 and 'h' or 'g') end
  end
  planet(c, 196, 690, 10, '1ae')
  P.save('background-server-farm', c)
end

-- World 5, The Event Horizon: clouds of dust that glow, and a black hole
do
  local random = P.random(15)
  local c = P.canvas(WIDTH, HEIGHT)
  c:rect(0, 0, WIDTH, HEIGHT, '0')
  nebula(c, 177, ' 111122u', 0.5, 0.74)
  stars(c, random, 360, '222u33va')
  stars(c, random, 50, 'x5b')
  -- The black hole: a glowing edge, and a disc of fire around it
  c:ellipse(150, 420, 31.5, 31.5, 'u'):ellipse(150, 420, 30, 30, 'o'):ellipse(150, 420, 28.5, 28.5, 'y')
  planet(c, 150, 420, 27, '0', 'o')
  c:ellipse(150, 420, 27 * 1.5, 27 * 0.2, 'y')
  c:ellipse(150, 414, 27, 24, '0')
  planet(c, 40, 120, 8, '1uv')
  P.save('background-black-hole', c)
end

-- The stars in front
do
  local random = P.random(5)
  local c = P.canvas(WIDTH, HEIGHT)
  stars(c, random, 90, 'bc56d')
  for _ = 1, 14 do
    local x, y = random(2, WIDTH - 3), random(2, HEIGHT - 3)
    c:draw(x - 1, y - 1, { ' c ', 'cWc', ' c ' })
  end
  P.save('background-stars', c)
end
