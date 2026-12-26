-- Shared drawing code for all the artwork scripts.
--
-- Artwork is drawn on a Canvas: a grid of palette characters. A canvas can be
-- filled from text ("maps", one character per pixel) or with shapes, and is
-- then saved as an Aseprite file and exported as a PNG sprite sheet.

local P = {}

-- The one palette that all artwork uses. The character is what a pixel is
-- called in a map. '.' is transparent.
P.colors = {
  { '.', 0x000000 },
  -- Ink and night
  { '0', 0x0b0b1a },
  { '1', 0x1b1b3a },
  { '2', 0x2d2a5c },
  { '3', 0x4a3f8f },
  { '4', 0x7b5fc7 },
  { '5', 0xb49cf0 },
  { '6', 0xe6dcff },
  { 'W', 0xffffff },
  -- Metal
  { 'a', 0x3a4058 },
  { 'b', 0x6b7590 },
  { 'c', 0xa3adc2 },
  { 'd', 0xd8deea },
  -- Greens
  { 'e', 0x0f4a3a },
  { 'f', 0x1f7a4a },
  { 'g', 0x3fb55a },
  { 'h', 0x8fe36a },
  { 'i', 0xd6f58a },
  -- Blues
  { 'j', 0x123a6b },
  { 'k', 0x1f6fc4 },
  { 'l', 0x3fb0f0 },
  { 'm', 0x9fe4ff },
  -- Reds
  { 'r', 0x5a1030 },
  { 's', 0xa81f3c },
  { 't', 0xe8413c },
  -- Fire
  { 'o', 0xf08a2c },
  { 'y', 0xffc93c },
  { 'z', 0xfff08a },
  -- Pinks
  { 'p', 0xff6fae },
  { 'q', 0xffb3d1 },
  -- Browns
  { 'u', 0x5a3524 },
  { 'v', 0x8f5a38 },
  { 'x', 0xc98f5a },
}

local indexOf = {}
for i, entry in ipairs(P.colors) do
  indexOf[entry[1]] = i - 1
end

local function index(ch)
  local i = indexOf[ch]
  if i == nil then error('Unknown palette character "' .. tostring(ch) .. '"') end
  return i
end

function P.palette()
  local palette = Palette(#P.colors)
  for i, entry in ipairs(P.colors) do
    local rgb = entry[2]
    palette:setColor(i - 1, Color {
      r = (rgb >> 16) & 255,
      g = (rgb >> 8) & 255,
      b = rgb & 255,
      a = i == 1 and 0 or 255,
    })
  end
  return palette
end

-- A small random number generator, so that the artwork is the same every time
function P.random(seed)
  local state = seed
  return function(low, high)
    state = (state * 1103515245 + 12345) % 2147483648
    local value = state / 2147483648
    if low == nil then return value end
    return low + math.floor(value * (high - low + 1))
  end
end

-- Smooth noise that repeats after `periodX` and `periodY` cells
function P.noise(seed, periodX, periodY)
  local random = P.random(seed)
  local lattice = {}
  for i = 1, periodX * periodY do lattice[i] = random() end
  local function at(x, y)
    return lattice[(y % periodY) * periodX + (x % periodX) + 1]
  end
  return function(x, y)
    local x0, y0 = math.floor(x), math.floor(y)
    local fx, fy = x - x0, y - y0
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    local top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx
    local bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx
    return top + (bottom - top) * fy
  end
end

-- 4x4 ordered dither pattern, with values from 0 to 15
local BAYER = {
  { 0, 8, 2, 10 },
  { 12, 4, 14, 6 },
  { 3, 11, 1, 9 },
  { 15, 7, 13, 5 },
}

function P.dither(x, y)
  return (BAYER[y % 4 + 1][x % 4 + 1] + 0.5) / 16
end

--------------------------------------------------------------------------------
-- Canvas
--------------------------------------------------------------------------------

local Canvas = {}
Canvas.__index = Canvas

function P.canvas(width, height)
  local canvas = setmetatable({ width = width, height = height, pixels = {} }, Canvas)
  for i = 1, width * height do canvas.pixels[i] = 0 end
  return canvas
end

-- Makes a canvas from rows of text, one character per pixel
function P.map(rows)
  local width = #rows[1]
  local canvas = P.canvas(width, #rows)
  canvas:draw(0, 0, rows)
  return canvas
end

function Canvas:get(x, y)
  if x < 0 or y < 0 or x >= self.width or y >= self.height then return 0 end
  return self.pixels[y * self.width + x + 1]
end

function Canvas:setIndex(x, y, i)
  if x < 0 or y < 0 or x >= self.width or y >= self.height then return end
  self.pixels[y * self.width + x + 1] = i
end

function Canvas:set(x, y, ch)
  self:setIndex(x, y, index(ch))
  return self
end

-- Draws rows of text. A space leaves the pixel as it is.
function Canvas:draw(left, top, rows)
  local width = #rows[1]
  for rowNumber, row in ipairs(rows) do
    if #row ~= width then
      error('Row ' .. rowNumber .. ' is ' .. #row .. ' wide, expected ' .. width .. ': ' .. row)
    end
    for column = 1, width do
      local ch = row:sub(column, column)
      if ch ~= ' ' then self:set(left + column - 1, top + rowNumber - 1, ch) end
    end
  end
  return self
end

function Canvas:rect(x, y, width, height, ch)
  for yy = y, y + height - 1 do
    for xx = x, x + width - 1 do self:set(xx, yy, ch) end
  end
  return self
end

function Canvas:ellipse(cx, cy, rx, ry, ch)
  for y = math.floor(cy - ry), math.ceil(cy + ry) do
    for x = math.floor(cx - rx), math.ceil(cx + rx) do
      local dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
      if dx * dx + dy * dy <= 1 then self:set(x, y, ch) end
    end
  end
  return self
end

function Canvas:line(x0, y0, x1, y1, ch)
  local steps = math.max(math.abs(x1 - x0), math.abs(y1 - y0))
  for step = 0, steps do
    local t = steps == 0 and 0 or step / steps
    self:set(math.floor(x0 + (x1 - x0) * t + 0.5), math.floor(y0 + (y1 - y0) * t + 0.5), ch)
  end
  return self
end

-- A shaded ball or egg, lit from the top left. `ramp` is a string of palette
-- characters from dark to light. `dithered` mixes neighbouring shades.
function Canvas:ball(cx, cy, rx, ry, ramp, dithered)
  local shades = #ramp
  for y = math.floor(cy - ry), math.ceil(cy + ry) do
    for x = math.floor(cx - rx), math.ceil(cx + rx) do
      local dx, dy = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
      local distance = dx * dx + dy * dy
      if distance <= 1 then
        -- How much the surface faces the light
        local dz = math.sqrt(1 - distance)
        local light = (-dx * 0.45 - dy * 0.6 + dz * 0.66) * 0.5 + 0.5
        local level = light * shades
        if dithered then level = level + P.dither(x, y) - 0.5 end
        local shade = math.max(1, math.min(shades, math.floor(level) + 1))
        self:set(x, y, ramp:sub(shade, shade))
      end
    end
  end
  return self
end

-- Puts another canvas on top of this one. Transparent pixels are skipped.
function Canvas:paste(other, left, top)
  for y = 0, other.height - 1 do
    for x = 0, other.width - 1 do
      local i = other:get(x, y)
      if i ~= 0 then self:setIndex(left + x, top + y, i) end
    end
  end
  return self
end

function Canvas:copy()
  local copy = P.canvas(self.width, self.height)
  for i, value in ipairs(self.pixels) do copy.pixels[i] = value end
  return copy
end

-- Copies the left half onto the right half
function Canvas:mirror()
  for y = 0, self.height - 1 do
    for x = 0, math.floor(self.width / 2) - 1 do
      self:setIndex(self.width - 1 - x, y, self:get(x, y))
    end
  end
  return self
end

function Canvas:flipped()
  local flipped = P.canvas(self.width, self.height)
  for y = 0, self.height - 1 do
    for x = 0, self.width - 1 do
      flipped:setIndex(self.width - 1 - x, y, self:get(x, y))
    end
  end
  return flipped
end

-- Makes the picture narrower, keeping it in the middle of the canvas
function Canvas:squeezed(newWidth)
  local squeezed = P.canvas(self.width, self.height)
  local left = math.floor((self.width - newWidth) / 2)
  for y = 0, self.height - 1 do
    for x = 0, newWidth - 1 do
      local sourceX = math.floor((x + 0.5) * self.width / newWidth)
      squeezed:setIndex(left + x, y, self:get(sourceX, y))
    end
  end
  return squeezed
end

-- Swaps colors (see recolored) in a part of the canvas
function Canvas:recolorArea(x0, y0, width, height, pairs_)
  local part = P.canvas(width, height)
  for y = 0, height - 1 do
    for x = 0, width - 1 do part:setIndex(x, y, self:get(x0 + x, y0 + y)) end
  end
  part = part:recolored(pairs_)
  for y = 0, height - 1 do
    for x = 0, width - 1 do self:setIndex(x0 + x, y0 + y, part:get(x, y)) end
  end
  return self
end

-- Moves everything on the canvas
function Canvas:shifted(dx, dy)
  local shifted = P.canvas(self.width, self.height)
  for y = 0, self.height - 1 do
    for x = 0, self.width - 1 do
      shifted:setIndex(x + dx, y + dy, self:get(x, y))
    end
  end
  return shifted
end

-- Swaps colors: pairs is a string like "gh hi", meaning g becomes h and h becomes i
function Canvas:recolored(pairs_)
  local swaps = {}
  for from, to in pairs_:gmatch('(%S)(%S)') do swaps[index(from)] = index(to) end
  local copy = self:copy()
  for i, value in ipairs(copy.pixels) do
    if swaps[value] then copy.pixels[i] = swaps[value] end
  end
  return copy
end

-- Fills the empty areas that are closed in by the picture, so that the
-- background does not show through it. What is empty around it stays empty.
function Canvas:fillHoles(ch)
  local ink = index(ch)
  local outside, queue = {}, {}
  local function visit(x, y)
    if x < 0 or y < 0 or x >= self.width or y >= self.height then return end
    local i = y * self.width + x + 1
    if self.pixels[i] ~= 0 or outside[i] then return end
    outside[i] = true
    table.insert(queue, { x, y })
  end
  for x = 0, self.width - 1 do visit(x, 0); visit(x, self.height - 1) end
  for y = 0, self.height - 1 do visit(0, y); visit(self.width - 1, y) end
  while #queue > 0 do
    local x, y = table.unpack(table.remove(queue))
    visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1)
  end
  for i = 1, #self.pixels do
    if self.pixels[i] == 0 and not outside[i] then self.pixels[i] = ink end
  end
  return self
end

-- Draws a one pixel line around everything on the canvas
function Canvas:outline(ch, corners)
  local ink = index(ch)
  local source = self:copy()
  for y = 0, self.height - 1 do
    for x = 0, self.width - 1 do
      if source:get(x, y) == 0 then
        local touches = source:get(x - 1, y) ~= 0 or source:get(x + 1, y) ~= 0
          or source:get(x, y - 1) ~= 0 or source:get(x, y + 1) ~= 0
        if not touches and corners then
          touches = source:get(x - 1, y - 1) ~= 0 or source:get(x + 1, y - 1) ~= 0
            or source:get(x - 1, y + 1) ~= 0 or source:get(x + 1, y + 1) ~= 0
        end
        if touches then self:setIndex(x, y, ink) end
      end
    end
  end
  return self
end

--------------------------------------------------------------------------------
-- Saving
--------------------------------------------------------------------------------

local function toImage(canvas)
  local image = Image(canvas.width, canvas.height, ColorMode.INDEXED)
  for y = 0, canvas.height - 1 do
    for x = 0, canvas.width - 1 do
      image:drawPixel(x, y, canvas:get(x, y))
    end
  end
  return image
end

P.saved = {}

-- Saves frames (canvases of the same size) as an Aseprite file with one frame
-- each, and as a PNG with the frames next to each other.
function P.save(name, frames, frameDuration)
  if frames.pixels then frames = { frames } end
  local width, height = frames[1].width, frames[1].height
  local palette = P.palette()

  local sprite = Sprite(width, height, ColorMode.INDEXED)
  sprite:setPalette(palette)
  sprite.transparentColor = 0
  local layer = sprite.layers[1]
  layer.name = name
  for number, canvas in ipairs(frames) do
    if canvas.width ~= width or canvas.height ~= height then
      error(name .. ': frame ' .. number .. ' has another size than frame 1')
    end
    local frame = number == 1 and sprite.frames[1] or sprite:newEmptyFrame()
    frame.duration = frameDuration or 0.1
    sprite:newCel(layer, frame, toImage(canvas), Point(0, 0))
  end
  sprite:saveAs(app.fs.joinPath(P.root, 'art', 'aseprite', name .. '.aseprite'))
  sprite:close()

  local sheet = P.canvas(width * #frames, height)
  for number, canvas in ipairs(frames) do
    sheet:paste(canvas, (number - 1) * width, 0)
  end
  local sheetSprite = Sprite(sheet.width, sheet.height, ColorMode.INDEXED)
  sheetSprite:setPalette(palette)
  sheetSprite.transparentColor = 0
  sheetSprite:newCel(sheetSprite.layers[1], 1, toImage(sheet), Point(0, 0))
  sheetSprite:saveCopyAs(app.fs.joinPath(P.root, 'src', 'artwork', 'pixel', name .. '.png'))
  sheetSprite:close()

  table.insert(P.saved, {
    name = name, sheet = sheet, frames = #frames, width = width, height = height,
    duration = frameDuration or 0.1,
  })
  print(string.format('%-18s %3d x %-3d  %d frame(s)', name, width, height, #frames))
end

-- Copies a finished PNG file to the game as it is, for pictures that are not
-- drawn by these scripts. It has one frame, and can not be used with P.frame
-- or in a preview.
function P.copy(name, path)
  local image = Image { fromFile = path }
  if not image then error(name .. ': can not read ' .. path) end
  local source = assert(io.open(path, 'rb'))
  local bytes = source:read('a')
  source:close()
  local target = assert(io.open(app.fs.joinPath(P.root, 'src', 'artwork', 'pixel', name .. '.png'), 'wb'))
  target:write(bytes)
  target:close()

  table.insert(P.saved, {
    name = name, frames = 1, width = image.width, height = image.height, duration = 0.1,
  })
  print(string.format('%-18s %3d x %-3d  copied', name, image.width, image.height))
end

-- One frame of something that is already saved, to use in another picture
function P.frame(name, number)
  for _, saved in ipairs(P.saved) do
    if saved.name == name and saved.sheet then
      local frame = P.canvas(saved.width, saved.height)
      local left = ((number or 1) - 1) * saved.width
      for y = 0, saved.height - 1 do
        for x = 0, saved.width - 1 do
          frame:setIndex(x, y, saved.sheet:get(left + x, y))
        end
      end
      return frame
    end
  end
  error('No picture called ' .. name .. ' is drawn yet')
end

-- Saves an enlarged picture of sheets on a dark background, to look at the result
function P.preview(path, names, scale)
  local wanted = {}
  for _, name in ipairs(names) do wanted[name] = true end
  local sheets, width, height = {}, 0, 2
  for _, saved in ipairs(P.saved) do
    if saved.sheet and (#names == 0 or wanted[saved.name]) then
      table.insert(sheets, saved.sheet)
      width = math.max(width, saved.sheet.width + 4)
      height = height + saved.sheet.height + 2
    end
  end
  if #sheets == 0 then return end
  local image = Image(width * scale, height * scale, ColorMode.RGB)
  image:clear(app.pixelColor.rgba(0x1b, 0x1b, 0x3a, 255))
  local palette = P.palette()
  local top = 2
  for _, sheet in ipairs(sheets) do
    for y = 0, sheet.height - 1 do
      for x = 0, sheet.width - 1 do
        local i = sheet:get(x, y)
        if i ~= 0 then
          local color = palette:getColor(i)
          local pixel = app.pixelColor.rgba(color.red, color.green, color.blue, 255)
          for sy = 0, scale - 1 do
            for sx = 0, scale - 1 do
              image:drawPixel((x + 2) * scale + sx, (top + y) * scale + sy, pixel)
            end
          end
        end
      end
    end
    top = top + sheet.height + 2
  end
  image:saveAs(path)
end

-- Saves one enlarged canvas as a PNG anywhere in the project, for pictures
-- that the game does not load as sprites (the icon in the browser tab)
function P.export(path, canvas, scale)
  local image = Image(canvas.width * scale, canvas.height * scale, ColorMode.RGB)
  local palette = P.palette()
  for y = 0, canvas.height - 1 do
    for x = 0, canvas.width - 1 do
      local i = canvas:get(x, y)
      if i ~= 0 then
        local color = palette:getColor(i)
        local pixel = app.pixelColor.rgba(color.red, color.green, color.blue, 255)
        for sy = 0, scale - 1 do
          for sx = 0, scale - 1 do
            image:drawPixel(x * scale + sx, y * scale + sy, pixel)
          end
        end
      end
    end
  end
  image:saveAs(app.fs.joinPath(P.root, path))
end

return P
