# WowArcana artwork

Frames, panels, buttons, ornaments and scenes made for [wowarcana.com](https://wowarcana.com). React components that wear them: [components.wowarcana.com](https://components.wowarcana.com).

![Frames](preview.webp)

| Folder | Files | What it holds |
| --- | --- | --- |
<!-- folders -->

`manifest.json` lists the size and SHA-256 of every file. `frames.json` holds the measures of the frames and panels:

- `picture`: a whole painting. `window` is its opening in per cent (top, right, bottom, left), `clip` the outline of the opening.
- `rail`: a frame cut into nine parts. `bands` is the thickness of its sides in pixels of the file.
- `plate`: a panel cut into nine parts. `slice` is where the corners end, `rail` the thickness between them, `carved` a pattern to repeat.

`AtlasPictureFrame`, `AtlasFrameRail` and `AtlasPlate` of the component library take these numbers. All files with live examples: [components.wowarcana.com/artwork](https://components.wowarcana.com/artwork/).

## Use

- One thin frame on the main block of a page. Rows, tables, filters and buttons stay plain.
- A picture frame keeps its proportions: `object-fit: contain`, with the picture under its opening.
- Panels and buttons are nine-slice: `border-image` with the same slice on every size, corners never stretched.

## Origin

The files are generated illustrations made for the site, except the logo in `brand`, which belongs to WowArcana. Artwork of World of Warcraft (icons, maps, portraits, interface textures, loading screens), pictures of guide sites and fonts are not here. World of Warcraft and its names belong to Blizzard Entertainment; this project is not affiliated with it.

The folder is rebuilt from the site's repository. Changes made here by hand are overwritten.
