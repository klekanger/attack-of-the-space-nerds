-- Explosions, the engine flame, the laser beam and the shield bubbles.

-- A ball of fire that grows, cools down and breaks up into smoke
local HEAT = 'Wzyotsra'
local GROW = { 0.4, 0.7, 0.9, 1, 1, 1, 1 }
local HOLE = { 0, 0, 0, 0.25, 0.5, 0.75, 0.95 }
local COOL = { 0, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5 }

local function explosion(size, seed)
  local edgeNoise, holeNoise = P.noise(seed, 5, 5), P.noise(seed + 1, 5, 5)
  local center, radius = size / 2, size / 2 - 1
  local frames = {}
  for frame = 1, #GROW do
    local c = P.canvas(size, size)
    for y = 0, size - 1 do
      for x = 0, size - 1 do
        local dx, dy = x + 0.5 - center, y + 0.5 - center
        local distance = math.sqrt(dx * dx + dy * dy) / radius
        local rough = edgeNoise(x / size * 5, y / size * 5)
        local edge = GROW[frame] * (0.7 + 0.3 * rough)
        local hole = HOLE[frame] * (0.5 + holeNoise(x / size * 5, y / size * 5))
        if distance <= edge and distance >= hole then
          local heat = distance / edge * 3.5 + COOL[frame] + rough
          local shade = math.min(#HEAT, math.floor(heat) + 1)
          c:set(x, y, HEAT:sub(shade, shade))
        end
      end
    end
    frames[frame] = c
  end
  return frames
end

P.save('explosion', explosion(32, 11), 0.06)
P.save('explosion-big', explosion(64, 23), 0.07)

-- The flame behind the player's ship. Frames: short, normal and long, two of each that flicker.
local flames = {}
for _, length in ipairs { 5, 9, 14 } do
  for flicker = 0, 1 do
    local c = P.canvas(8, 14)
    local rows = length - flicker
    for y = 0, rows - 1 do
      local along = y / rows
      local half = 3.4 * (1 - along) ^ 0.8
      if y == 0 then half = 2.5 end
      for x = 0, 7 do
        local side = math.abs(x + 0.5 - 4)
        if side <= half then
          local heat = side / 3.4 + along * 0.9 + flicker * 0.08
          c:set(x, y, heat < 0.3 and 'W' or heat < 0.55 and 'z' or heat < 0.8 and 'y'
            or heat < 1.05 and 'o' or 't')
        end
      end
    end
    table.insert(flames, c)
  end
end
P.save('engine-flame', flames, 0.05)

-- The beam of the laser weapon. The second frame glows a little less.
local laser = P.canvas(5, 24)
laser:rect(0, 1, 5, 21, 'l'):rect(1, 0, 3, 24, 'm'):rect(2, 1, 1, 22, 'W')
laser:set(1, 23, '.'):set(3, 23, '.'):set(1, 0, 'l'):set(3, 0, 'l')
P.save('laser', { laser, laser:recolored('lk ml') }, 0.05)

-- A bubble with a bright rim, a shine on the upper left side and a glint
local function bubble(width, height, rim, shine)
  local cx, cy = width / 2, height / 2
  local c = P.canvas(width, height)
  c:ellipse(cx, cy, cx - 0.5, cy - 0.5, rim)
  c:ellipse(cx, cy, cx - 1.5, cy - 1.5, '.')
  local shift = math.max(1.5, width / 25)
  local inner = P.canvas(width, height)
  inner:ellipse(cx, cy, cx - 1.5, cy - 1.5, shine)
  inner:ellipse(cx + shift, cy + shift, cx - 1.5, cy - 1.5, '.')
  c:paste(inner, 0, 0)
  local x, y = math.floor(cx * 0.45), math.floor(cy * 0.4)
  c:set(x, y, 'W'):set(x + 1, y - 1, 'W'):set(x - 1, y + 1, 'W')
  return c
end

-- Around the player's ship when the player has a shield
P.save('shield', bubble(38, 32, 'l', 'm'))
-- Around the enemies that only the laser gets through
P.save('enemy-shield', bubble(30, 32, 'p', 'q'))
P.save('boss-shield', bubble(90, 100, 'p', 'q'))
