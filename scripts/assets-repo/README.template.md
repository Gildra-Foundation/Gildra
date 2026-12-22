# WowArcana artwork

Frames, panels, buttons, ornaments and scenes made for [wowarcana.com](https://wowarcana.com). React components that wear them: [Gildra-Foundation/components](https://github.com/Gildra-Foundation/components).

![Frames](preview.webp)

| Folder | Files | What it holds |
| --- | --- | --- |
<!-- folders -->

`manifest.json` lists the size and SHA-256 of every file.

## Use

- One thin frame on the main block of a page. Rows, tables, filters and buttons stay plain.
- A picture frame keeps its proportions: `object-fit: contain`, with the picture under its opening.
- Panels and buttons are nine-slice: `border-image` with the same slice on every size, corners never stretched.

## Origin

The files are generated illustrations made for the site, except the logo in `brand`, which belongs to WowArcana. Artwork of World of Warcraft (icons, maps, portraits, interface textures, loading screens), pictures of guide sites and fonts are not here. World of Warcraft and its names belong to Blizzard Entertainment; this project is not affiliated with it.

The folder is rebuilt from the site's repository. Changes made here by hand are overwritten.
