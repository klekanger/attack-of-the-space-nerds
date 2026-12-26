-- The backgrounds: one picture of space for each world, and a layer of stars
-- that scrolls faster on top of them. They are two screens tall, and the top
-- edge fits the bottom edge so that they can repeat.
--
-- The pictures of the worlds are finished PNG files in art/backgrounds, which
-- are copied as they are: they have darker colors than the palette has, so
-- that the sprites stand out against them. Only the stars are drawn here.

local WIDTH, HEIGHT = 240, 800

local function stars(c, random, count, shades)
  for _ = 1, count do
    local shade = random(1, #shades)
    c:set(random(0, WIDTH - 1), random(0, HEIGHT - 1), shades:sub(shade, shade))
  end
end

for _, world in ipairs({ 'geek-belt', 'nerd-nebula', 'mothership', 'server-farm', 'black-hole' }) do
  P.copy('background-' .. world, app.fs.joinPath(P.root, 'art', 'backgrounds', 'background-' .. world .. '.png'))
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
