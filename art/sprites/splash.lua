-- The picture behind the title on the intro screen: a line of nerds at the
-- top. It is put together from the other pictures, so it needs the enemies to
-- be drawn first. The rest is left empty for the title, buttons and credits,
-- which are HTML that moves with the size of the window.

local c = P.canvas(240, 400)

local line = {
  { 'scary-geek', 3 },
  { 'sniper', 1 },
  { 'big-ears', 1 },
  { 'diver', 1 },
  { 'cool-nerd', 7 },
}
local GAP, BOTTOM = 14, 42

local width = -GAP
for _, entry in ipairs(line) do
  width = width + P.frame(entry[1], entry[2]).width + GAP
end

local x = math.floor((c.width - width) / 2)
for _, entry in ipairs(line) do
  local picture = P.frame(entry[1], entry[2])
  c:paste(picture, x, BOTTOM - picture.height)
  x = x + picture.width + GAP
end

P.save('splash', c)
