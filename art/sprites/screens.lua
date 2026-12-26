-- The pictures for the screens around the game: the title, the boss warning,
-- the upgrades, game over and the panels beside the game on a wide screen.
-- They are finished PNG files in art/screens, which are copied as they are.

local names = {
  'title-background', 'title-bosses', 'logo-space-nerds',
  'boss-warning-background', 'boss-warning-rays', 'boss-warning-tape', 'lettering-warning',
  'upgrade-background',
  'game-over-background', 'lettering-game-over',
  'desktop-side-left', 'desktop-side-right',
}

for _, name in ipairs(names) do
  P.copy(name, app.fs.joinPath(P.root, 'art', 'screens', name .. '.png'))
end
