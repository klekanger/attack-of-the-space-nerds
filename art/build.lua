-- Draws all the artwork for the game.
-- Run it with `pnpm run art`. To draw only some files: `pnpm run art ships enemies`
--
-- Each file in art/sprites draws one group of pictures. The results are saved
-- as Aseprite files in art/aseprite (to look at or edit by hand), and as PNG
-- sprite sheets in src/artwork/pixel (what the game loads).

local root = app.params.root
if not root then error('Run this with: pnpm run art') end

P = dofile(app.fs.joinPath(root, 'art', 'lib', 'pixel.lua'))
P.root = root

local groups = { 'ships', 'enemies', 'bosses', 'items', 'effects', 'backgrounds', 'screens' }
local everything = #groups
if app.params.only and app.params.only ~= '' then
  groups = {}
  for name in app.params.only:gmatch('[^,]+') do table.insert(groups, name) end
end

app.fs.makeAllDirectories(app.fs.joinPath(root, 'art', 'aseprite'))
app.fs.makeAllDirectories(app.fs.joinPath(root, 'src', 'artwork', 'pixel'))

for _, group in ipairs(groups) do
  local path = app.fs.joinPath(root, 'art', 'sprites', group .. '.lua')
  if app.fs.isFile(path) then dofile(path) end
end

-- The game reads the sizes and frame counts from this file
if #groups == everything then
  local lines = {}
  for _, saved in ipairs(P.saved) do
    local key = saved.name:gsub('-(%l)', string.upper)
    table.insert(lines, string.format(
      '  "%s": {\n    "file": "%s.png",\n    "width": %d,\n    "height": %d,\n    "frames": %d,\n    "frameDuration": %d\n  }',
      key, saved.name, saved.width, saved.height, saved.frames, math.floor(saved.duration * 1000 + 0.5)))
  end
  local file = io.open(app.fs.joinPath(root, 'src', 'artwork', 'pixel', 'sprites.json'), 'w')
  file:write('{\n' .. table.concat(lines, ',\n') .. '\n}\n')
  file:close()
end

if app.params.preview then
  local names = {}
  for name in (app.params.names or ''):gmatch('[^,]+') do table.insert(names, name) end
  P.preview(app.params.preview, names, tonumber(app.params.scale) or 8)
end
