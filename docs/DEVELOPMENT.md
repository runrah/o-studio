# How O-Studio works inside

`app.src.html` is one file, split into blocks with `// ==== NAME ====` headings. The comments at the top of each block say more than this page does.

## The three tabs

- `mode` is `'m'` map, `'c'` courses (same as `edOn`) or `'r'` routes. `setMode(m)` switches.
- The map tab plugs in through `setMapTab({...})`. Its code is the block "MAPPING TAB" at the end of the script.
- The map gets the space, above all the height, because legs are drawn tall and narrow. Buttons go in the left column (`#rail`), not above or below the map. Check both 390x844 and 1440x800.
- `#rail` holds groups of tools (`.tg`, made by `toolGroup` or written in the page). A computer shows all of them. A phone shows the ones with class `p1`; "Menu" opens the rest (`#rail.all`).
- `placeLegbar` moves the three tabs and the leg controls: into the column on a computer; on a phone the tabs go in `#dock` at the bottom, beside the button that opens the panel.
- The panel (`#sheet`) has the same width in all tabs (`--side`), and each of its pages fills it from top to bottom. `setPanel(false)` puts it away on a computer. `resizeKeep` keeps the map's scale when the width changes.

## Coordinates

- Map units are 0.01 mm with y up, as in OCAD. `flipSum - y` gives the drawing's y. `toS` and `fromS` go to and from the turned view in leg view.
- To projected metres: `E = E0 + k(cos a X + sin a Y)`, `N = N0 + k(-sin a X + cos a Y)`, where a is the grivation.

## Files O-Studio reads

- `.wcd`: an MFC archive (header `fa fa 00 00`, Unicode CStrings) with a whole OCAD map inside (header `AD 0C`, its length in the 4 bytes at start - 8), then controls, courses and classes. Newer and older Condes write the course header differently, see `courseAt()`.
- The number in the 2 bytes at offset 4 of a `.wcd` is the version of Condes: 10704 is 10.7.4, 11100 is 11.1. The Condes data begins at the class name `COCADBackgroundMap`, but a file without background maps does not have it; `condesStart()` then takes the end of the OCAD map. Tried with files from 10.7.4, 10.8.18 and 11.1.
- Control types: 0 control, 1 start, 2 crossing point, 4 finish.
- Control descriptions stand at the end of each control record in a `.wcd`: seven groups of a u8 number of symbols and two texts (`wcdDesc`). Group 1 is column C, 2 is D (a second feature is its second text), 3 E, 4 F, 5 G. Condes numbers F and G its own way: 11.1 is a bend, and the places are 12.1 to 12.14 with 12.14 for between. That numbering was checked against the map for one file; sizes and column H have not been seen, so anything unknown is left out and named in a message.
- The course length text in a `.wcd` can be out of date. `courseKm()` works it out from the controls.
- `.omap` and `.xmap`: XML format only. ISOM 2000 symbol numbers are mapped to ISOM 2017.
- An OCAD course setting project (`.ocd` with file type 1, `isProj`) has courses but no map. `cfOcad` reads it: objects with string type 1 are the controls (`Y` s, c or f, `a` the code, `c` to `h` the columns of the description, as in `11.204` = 11.2 to the east), parameter strings of type 2 are the courses. Only what a real file has shown is read. Forks, map exchanges, sizes in the description and classes are not; a course with an unknown part gets a warning.
- Two files at once (`openMany`): one is the map, the others have the courses (a project, or a `.wcd` or `.omap` with courses). `cfFit` moves them by the georeferences and refuses courses that lie outside the map. `cfPut` adds them as one edit, so they are saved with the map file and can be undone. The same file again adds nothing; a changed one asks. A project opened alone goes onto the open map, or asks for its map (`cfLone`).
- `.ppen` (Purple Pen, block "PURPLE PEN FILES", `cfPpen`): XML with courses but no map, so it goes the same way as an OCAD course project (`isCrs`). Its places are mm on the paper of its map: `paper: true` makes `cfFit` skip the georeferences, and a map with another name or scale gives a warning. Written after Purple Pen's own reader.
  - Forks and loops: every way through is a course of its own, named with Purple Pen's letters (`letters`, `ways`), at most `PP_MAX`. Such courses can be chosen under Relays. The teams are not read, since O-Studio shares the forks out differently.
  - A crossing point inside a course becomes a bend and a line in the descriptions, because `co.seq` has no crossing points. A map exchange point becomes a start inside the course.
  - Cuts in circles are kept as angles (`cuts`) until `cfFit`, where the size of the circles is known.
  - Left out, with a message: score courses (only their controls), map issue points, texts, pictures, drawn lines and shapes, white areas, registration marks, temporary constructions, and which course a symbol belongs to. Left out without a message: print areas, own texts in the descriptions, climb, expected runners, secondary titles, sizes and colours. Maps in PDF or picture form are refused.
  - Checked with 157 files from Purple Pen's repository: the codes of the variations against its unit test, order of controls and course lengths against its IOF XML exports, and one course against its own print. O-Studio does not write `.ppen`. Test: `t79.js`.
- Files are recognised by content, not name, because phones may add `.txt`. A file starting with `{` is a routes file.

## Files O-Studio writes

- The opened file is never changed. The result is read back and compared before it is handed out.
- `.wcd` (`wcdWrite`) is patched, never rebuilt: controls and courses are two counted, untagged lists, so records can be added without disturbing class numbers. No change gives an identical file. `W_TPL` holds patterns for a new control and course, with dummy places.
- A `.wcd` also has a list of course lines in front of the controls (u32 count, then records with the codes and places of both ends). `wcdLegs` keeps those places and codes up to date. A leg without a record is normal. Each point has a number: 1 when the line is drawn to the next point, 0 when that piece is cut away. `wcdLegs` writes gaps in lines this way, and `parseCondes` reads them. Bends: see "Bends in the lines between controls".
- A control circle in a `.wcd` is 36 pieces of 10 degrees, one bit each, from east and against the clock. A set bit is cut away. `wRing*` read and write them, so a gap in a circle is rounded to whole pieces in Condes.
- Not written to `.wcd`: changed control descriptions (the file keeps the ones made in Condes), first aid, refreshments, forbidden routes, crossing sections, registration marks. The save dialog says so.
- Condes 10.7.4 differs in two ways: a course can carry its own page setup behind its data (`W_PAGE` to `W_PEND`, with the number of the course in it), and a control has 4 bytes less in each of its eight number settings, so the pattern for a new control is shortened. Changed files have not been opened in Condes 10, and the save dialog says that too.
- In files from Condes 10 a control, and its entry in a course, can carry something for five canvases instead of one: a count, then that many numbered values of which only the first is filled in (`wPlace`, `wPer`). A course can also have an empty place for page setups (`W_NOPG`). A new course cannot be saved into such a file unless it has a course to use as pattern; saving then stops with a message.
- A course with only a start and a finish has no `FF FF FF FF` in front of its empty place for page setups; `wcdLists` knows both forms.
- Forbidden areas and boundaries (`wcdSym`): u32 count and the records, then the overlay objects (u16 count). `wcdObjAt` finds those objects from the first class name after the courses, or, when there are none, from the end of the file. The data about the line is 64 bytes in 10.8 and 11, 47 in 10.7. An area can also stand among the texts and lines of one canvas; it stays there untouched, and `wcdCutShape` takes it out when it is deleted, if no later object refers back to an earlier class. When areas cannot be written, the rest is saved and the save dialog says so.
- `.omap` (`omapWrite`): a map part of its own with symbols named "O-Studio ...", objects tagged `routelab`.
- `.ocd` (`ocdWrite`): appended objects with the map's own 701 to 713 symbols. A drawing only, not OCAD course setting data.
- Checked by opening in Mapper 0.9.5: `.omap` and `.ocd`. Not yet checked: `.wcd` in Condes, `.ocd` in OCAD.
- Inside a Claude artifact, downloads refuse map files, so they are packed in a `.zip`, which O-Studio can also open.

## O-Track (.kmz)

- "Save for O-Track…" in the Save window of Courses (`kzDialog`, `kzBuild`). O-Track takes a `.kmz` as Condes and OCAD write it: the map as a picture and the courses, https://o-track.dk/en/about/admin.
- Inside: `doc.kml`, `files/map1.jpg` (the map without courses) and `files/course1.svg` and so on (`prCourse` with an own pen, `kzPen`). Folders: event > map > course > "Coordinates" > a placemark for each control, named `(S)`, `1 (31)`, `(F)`, with type and code in `ExtendedData`.
- Where this comes from: Condes' help, a test file made after a real Condes export (OpenARDF/Radio-Oracle), and what O-Track shows of public events. There the drawings of the courses are Condes' own `.svg`, the names are the ones above, and OCAD files have no `.svg`. The corners fit a turned UTM rectangle within 1 mm (one event 3 cm), which a `LatLonBox` cannot hold, so they are written as `gx:LatLonQuad`. Not known from a real file: where in the folders Condes puts the two pictures. It is our reading that the map lies beside the courses and each drawing in its course.
- **Not yet tried in O-Track itself**, because only club administrators can upload.
- Size: 300 dpi at the scale of the print, at most 1:10 000, and no more than 5000 pixels a side (O-Track's limit) or 16 million in all (what phones can draw).
- The numbers are drawn as lines (`KZ_DIG`), so that no fonts are needed. The comments in a `.wcd` are left out. Forbidden areas and other symbols that are shown go on the map.
- Needs UTM coordinates in the map. Test: `t85.js pc|phone`.

## Saved on the device

Keys keep the app's old name, `wcdviewer`, so that saved work still opens.

- `localStorage`: `wcdviewer.routes.<file>`, `.courses.<file>`, `.hard.<file>` (forest hardness), `.checkok.<file>` and more. `<file>` is name and size.
- `IndexedDB`: `wcdviewer` (recent maps, height models), `wcdviewer.versions` (versions, never changed or deleted, except for their name), `wcdviewer.mapping` (fieldwork, scans).
- `wcdviewer.folder` (IndexedDB) holds the folder chosen in the browser, `wcdviewer.now.<name>` what was last kept there and `wcdviewer.device` a random name for this browser. They belong to this device and are left out of `LS_PROJ` on purpose. See "A folder on the computer".
- A new version of a file with the same name takes over the routes: `findPrev()` and `migrate()`.
- File > Rename… (or a click on the name) gives the open map another name: `renameMap()`. Everything above is found by the file's name, so all of it moves, for all files of the same map (`baseName()`), versions included. Records are copied first, then the names in `localStorage` and `fileKey` change in one go, and the old records are deleted last; when something fails before that, all is put back. Things kept as `wcdviewer.<word>.<name|size>` move by themselves. Something kept once per map must be added to `LS_PROJ`.
- Never put classes on the course objects: `edHash()` covers those, and saved course edits would be dropped. Read them with `clsOf(co)`.
- Class names are shown in English (M21, W21) or, with `settings.names` = `da`, in Danish (H21, D21). `clsName(n)` does this for showing only. The keys of `RUN_CLS`, saved data and names read from a file stay as they are, also when saving. A new name typed in the app is kept in the language shown.

## Private notes

- Block "PRIVATE NOTES", names `n…`. Notes to oneself on a leg, a control, a course or a place. They are not the comments of a Condes file (`items`).
- Kept once per map in `wcdviewer.notes.<map>` (in `LS_PROJ`), so every file and version of a map shows the same notes. They are left out of `stateObj()`, `fileObj()`, versions, prints and map files on purpose: a file may go to somebody else. Only the tick "Put my notes in the file" (`nTick`, `nExp`) adds them to a routes file, a backup, one version with routes or all versions. The tick is off again each time.
- `nLink` finds what a note is about: first the place, then the control code, within `MOVE_MAX` when a file is opened and at any distance after an edit made here (`edSave` calls it). What it found is in `nR`; the note itself is only changed by an edit, so looking at an old version changes nothing. A course is found by name, then by the same controls.
- In the user's folder each device writes `RouteLab data/notes <device>.json` and joins those of the others (`fsNotes`, `nMerge`): the newest text of each note counts, and a deleted note stays as a mark.
- Signs on the map: `nDraw`, only for what is shown, never in the Map tab. `nTap` opens one, `nAt` is the Note tool (`edTool` 'q').
- Not covered by undo. Test: `tests/map-tab/t37.js pc|phone`, which needs no map of your own.

## A folder on the computer (OneDrive, Dropbox)

- Only on the website, in Chrome and Edge on a computer (`fsWeb()`: needs `showDirectoryPicker` and a page that is not in a frame). O-Studio only writes files in the folder the user chose; the user's own sync program sends them on. Nothing is sent by O-Studio.
- In the folder: `<map> O-Studio.<ext>` is the map with its courses as it is now, for Condes, OCAD or Mapper. `<map> versions/` holds the numbered versions, and `RouteLab data/` in it the original map (by hash) and one `now <device>.json` per computer with courses, routes and fieldwork.
- `fsTouch` marks a change. `fsNow` saves 4 seconds later, at most every 20 seconds, only when something is different (`curSig`). `fsFlush` saves at once, before another map opens.
- Two computers never write the same `now` file. Each has a list of the others' states it has taken in (`seen`). A state that has seen mine is newer (`new`), one that has not is a conflict (`both`): the user chooses, and what is not chosen is first kept as a version (`fsAside`).
- The map file itself is only replaced when it is still the one O-Studio wrote. If another program changed it, the state is `file` and the user is asked.
- The browser may ask for permission again after a restart (state `ask`, `fsAllow` needs a click).
- Backgrounds and height models are not kept in the folder. Other browsers and phones have the .zip in Versions and sharing.
- Not tested: the browser's own folder window and permission question, and a real OneDrive.

## A new, empty map

- "New map" on the front page and in File opens the window `#nw` (`nwOpen`, block "A NEW, EMPTY MAP"). `nwOmap` writes an `.omap` text with a whole IOF set and no objects, and `openAny` opens it like any other file.
- A map without objects has no extent, so its size stands in the notes of the file ("O-Studio map area: 3000 x 2000 m", `NW_NOTE`). `readOmap` reads it into `MD.area`; the Map tab draws it as a dashed frame. Such a map opens in the Map tab as long as it has no controls.
- With coordinates the map gets UTM and magnetic north up: `nwUtm`, `nwDecl` (World Magnetic Model 2025, the same numbers as `automap/north.py` in AutOmap; replace both in 2030). `nwZone` keeps Denmark and south-west Norway in zone 32.
- `nwName` gives every new map a name of its own, because fieldwork, scans and versions are found by name.
- `nwOcd` writes such a map, or any `.omap` with an IOF set, as `.ocd`: an empty OCAD 12 file (`nwBlank`), then the usual `mtOcdOut` with the whole set (`iofAll`). It swaps the globals of the open map while it works and puts them back. Texts and courses are left out.
- A picture can be laid on an empty map by a known distance (`mtLineUp`, sheet -1).

## The old name

The program was called RouteLab until December 2026. The new name is what people see; these stay as they were, because files, folders and browsers already hold them:

- The keys in `localStorage` (`wcdviewer.*`), the tag `routelab` on objects in `.omap`, and the folder `RouteLab data` in a user's folder and in the `.zip` with versions.
- Endings and names are read in both forms: `<map> RouteLab.wcd`, the symbols and the map part `RouteLab ...` in `.omap` (renamed at the next save), and the size of an empty map (`NW_NOTE`). AutOmap's own `.zip` still ends in `_RouteLab.zip`.
- In a user's folder a map file that is there as `<map> RouteLab.<ext>` keeps that name (`fsLook`), or there would be two. New ones get `<map> O-Studio.<ext>`.
- Test: `node tests/map-tab/t78.js`, and the folder in `t35.js`.

### The old address

- The website moved from routelab-orienteering.org to o-studio.app. A browser keeps saved work per address, so the page at the old one (`moved/index.html`) hands it over: a button opens `site/move.html` at the new address and sends every record there with `postMessage`, from page to page. Nothing is uploaded, nothing at the old address is changed, and nothing that is at the new one already is overwritten. Somebody with nothing saved is sent on at once.
- The app itself stays at the old address under `/old/`, for people whose browser cannot do this: there they can save their work as files.
- The folder chosen in the browser (`wcdviewer.folder`) cannot be handed over. It must be chosen again.
- **A new database, or a new store in one, must also be added to `DBS` in `site/move.html`** (and a new database to `DBS` in `moved/index.html`). Test: `node tests/map-tab/t81.js`.
- `site/move.html` trusts the old domain. Delete it before that domain is ever given up.

## Front page

- `#home` is kept short on purpose: one main button (Open files), one second button (New map), the folder as a link (`.hl`) with one line on what it does, recent maps, and a `footer`: where the files stay, that work kept only in the browser can be lost (`#keep`; `fsHome` adds "Unless you choose a folder" where the browser can use one), and one row of links (About & guide, source, licences). The wording is agreed with the owner: ask before changing it. Longer explanations and news go on the About page; warnings about betas are shown on the maps they are about (`rkCard`). An error stands right under Open files.
- The top (`#hd`) shows the name O-Studio, drawn as an SVG by the small script right after `#home`. Every time the page is loaded, that script also plays the opening: logo, ring and route come apart as O and S, the green slides up (about 3 s, clock starts when the page has loaded). A tap or a key ends it. It is not played with reduced motion or with a `#` in the address, and not when going back from a map to the start page.
- The logo that prints use (icon.svg) is `#logoArt` in the head of the About page.

## About page

- `#abo`, block "ABOUT O-STUDIO": opened from the start screen, Help > About O-Studio and the address ending in `#about`. What O-Studio is, a film (no caption; `#abN` only shows when the film cannot be loaded), getting started, features, route predictions, a mail address for ideas and bugs, how to cite, licence. The old name is not mentioned there, at the owner's wish. Write "fictional", not "invented".
- The film (`site/about/film.mp4`, picture `film.jpg`) is copied to `dist/about/` and `dist/site/about/`. It is fetched only when it is played. It starts by itself only when the browser reports a fast connection that is not mobile data, without data saving or reduced motion; other browsers wait for Play. If the page may not play its own file directly, the film is fetched and played from memory.
- `tools/film/world.py` makes the fictional landscape and `tools/film/record.mjs` films the app with it. Never film a real map or course.
- `build.mjs` writes the day of the build into `AB_BUILT`, for the citation. It also puts in the links to the public source and the licences, on the front page and on About (`links`). Change the text when betas or fitted speeds change.
- `tools/licences_page.mjs` makes the short `licences.html` out of `licences.txt` (and the same in `gen/`): a line for each package, with its full licence folded under it. The texts must stay on the site: most of the licences ask for that. A new package gets a line by itself; add it to `APP` or `GEN` there to say what it does.
- Test: `node tests/map-tab/t54.js`.

## Maps from laser data

- The code behind it is AutOmap, in [its own repository](https://github.com/runrah/automap): the Python program in `automap/`, and `run.mjs`, `laz.mjs`, `las.mjs`, `make.mjs` and `net.mjs` in `browser/`. O-Studio uses one fixed commit of it, named in `tools/build_generator.sh`. Change AutOmap there first, then put the new commit in that file, build, and run `tests/generator`. `AUTOMAP_DIR=<folder> npm run generator` tries a change before it is committed.
- AutOmap's trained models are included, also on the public website. They are loaded when the first map is made: about 45 MB in all, 19 MB of it for the models. If the neural network cannot be loaded or run, the trained trees do its work, and the window says so when the map is ready. Test: `node tests/generator/net.mjs <file.laz>`.
- The window is the block "MAPS FROM LASER DATA". It loads `gen/run.mjs` when it opens, so `index.html` alone, without `gen/` beside it, cannot make maps.
- `laz.mjs` and `las.mjs` read the `.laz` pieces in several workers with laz-perf. `make.mjs` runs AutOmap in Python (Pyodide) in a worker. `net.mjs` runs the neural network with ONNX Runtime, on the graphics card if its answer matches the processor's on a test square.
- `automap.pipeline.steps()` is a generator that asks for what differs: the point cloud layers, the network and OpenStreetMap. `generate()` answers on a computer, `automap/web.py` in the browser. The rest is the same code, so change maps there, not in the page.
- Results may differ a little from the computer because the network's weights are stored at half size. Checked on one tile: the same objects.
- Everything in `gen/` is a plain file, because some hosts do not serve packed ones. `browser/native.txt` in AutOmap lists the compiled parts of the libraries that are taken. If AutOmap starts to use another part, add it there.
- At most 1.5 km² at a time (`GN_MAX`), because of memory. The area is rounded out to whole metres.
- A marked area on the open map: the Map tool `gen` (functions `gq…`, state `GQ`). The box is in map units, so it follows the turned map. AutOmap makes 40 m more on each side, and at least 200 x 200 m, because it needs the ground around a place. The result is cut to the box (`gqClip`), objects the map already shows are left out (`gqKnown`: same symbol, three quarters of it in the same place), and the rest is added in one step of Undo. It runs while the map is edited, and belongs to the map that was open when it started.
- A selection box drawn just before Generate is pressed is used as the area.
- Symbols: generated maps use O-Studio's own ISOM 2017-2 set. `node tools/make_automap_symbols.mjs <folder of the AutOmap repository>` writes it there, to `automap/data/`, in two sizes (1:15 000, and 150 % for 1:10 000 and larger). Run it again when the set in `iofdata` changes. The numbers AutOmap draws with are in `fot.py`, `terrain.py` and `vegetation.py`; for another symbol set (`--symbols`), `export.FALLBACKS` has the alternatives, and the type of symbol must fit.
- Maps generated before 27 December 2026 have another set, where some numbers mean something else. Fieldwork that moves from such a map to a new one gets the new numbers (`MT_OLD`, `mtReNo`).
- Colours of O-Studio's own sets are shown with the same CMYK formula as those of an .ocd (`ink` in `readOmap`). Other .omap files keep Mapper's screen colours.
- `node tests/generator/symbols.mjs <file.laz> [older generated map]` compares a generated map with a new one.
- Added objects lie in `FW.objs` with the others, but `g` tells who made them: `g:[certainty, basis, source]` is generated and untouched (no blue marking, follows the layer "Map from the file"), `g:0` was generated and then corrected, and no `g` is drawn by hand. The last two are fieldwork. A corrected or deleted generated object leaves an entry in `FW.hid` (`i:-1, g:1`), so a newer generated map does not bring it back. A newer map takes the place of the untouched ones inside its bounds. In a saved .omap or .ocd the untouched ones are ordinary map objects. Test: `node tests/generator/own.mjs <generated map .zip> <file.laz>`.
- Links to where data can be fetched: `DATA_AT` and `openData` (Help > Where to find map data). Laz2omap (Windows program) downloads .laz for Denmark and other countries, listed on its coverage page. MapMagic has everything else for Denmark but no .laz, and needs an account. Test: `node tests/generator/links.mjs <map> [phone]`.
- Test hook: `__gen`. Tests: `node tests/generator/make.mjs <file.laz>` and `node tests/generator/area.mjs <map> <file.laz> [phone]`.

## Route analysis

- `analyse()` samples a route every 5 m: terrain from the ISOM symbols, contours crossed, sidehill, streams and barriers.
- Time = length / (pace x terrain factor) + climb + a cost per contour off paths + sidehill. Factors are in `settings`. Pace, climb cost and terrain sensitivity depend on the class: always read them through `rp()`, not `settings`.
- A stream or ditch crossed off paths adds a fixed time: 3 s (304), 1 s (305) or 0.5 s (306) for M21, middle of the field. `streamSec()` scales it by pace x terrain sensitivity, at most double. These seconds are estimates, not fitted on GPS. Test: `t19.js`.
- Climb per leg is shown only as extra climb against the other routes of the leg. All routes of a leg share one net height change (`legNet()`).
- Up and down come from slope lines and closed rings (`contOrient`). The downhill direction of a slope line is `(-sin a, cos a)`. Always check changes here against real heights, not only for self-consistency.
- Gaps in contours up to 30 m are closed for the calculation (`bridgeContours`). Going out and back over one contour within 5 m does not count (`tickHeights`). A form line is half a contour.
- With a height model (GeoTIFF or ESRI ASCII in UTM), real heights are used instead.

## Route finder

- `autoRoutes()`: A* on a grid of seconds per metre plus the exact path network, then straightened and passed to `analyse()`.
- Alternatives are searched with a penalty near earlier routes, then once more without it inside their own corridor (`autoPolish()`), so that they keep to good paths.

## Drawing routes by hand

- While a route is drawn or edited (`pen` in `drawRoutes`), the points have a small fixed size on the screen. The line is as thick as that of a finished route: a thinner one was tried, and was not wanted.
- A dragged point keeps its distance to the finger or mouse (`dragAt`) and is shown where it would land. Pieces that cross something impassable are red meanwhile (`gaBad`). A mouse press (`ptFine`) snaps and grabs within a shorter distance than a finger.
- Go around (`goAround`, key G, on the tools only while the route crosses something, and on its card): `gaRoute` replaces only the pieces that cross something. In forest `gaWay` takes the shortest way, not the fastest, on a grid of 1.2 m or more with the exact tests of the analysis, and keeps 2 m away where there is room. On sprint, indoor, MTBO and ski maps `autoRoutes` searches between the two points. Points standing on something impassable are left out, and so is a point behind a barrier that would need a long way there and back. Never done by itself: drawn routes keep their line until the button is pressed.
- Tighten (`tighten`, `spTight`, sprint maps only): a drawn route gets the best line along the same way. The search runs within 8, else 4, else 2 m of the drawn line, on the coarse and the fine grid, and its line counts only when it is faster and `spSame` finds nothing between the two. Done when a drawn route reaches its control and on Done after a change (`settings.tight`), and with the button. Undo gives the drawn line back.

## Where the speeds come from

- Fitted on leg times from four public races in 2026 with GPS tracks on o-track.dk: 870 tracks and 14,349 legs. The scripts are in `tools/gps-fit/`. They download to `/tmp/gps`, and no tracks are kept here.
- Error on legs left out of the fit: 11.1 %. Which of two route types was faster: 78 % right.
- The split between path sizes is an estimate. Only narrow paths against wide roads was measured.
- Sprint speeds were fitted apart, see "Sprint maps (beta)".
- Free 30 m height models see tree tops and cannot be used for slopes in forest.

## Counterflow, course check, relays

- Counterflow (`legPaths`, `modScan`, `modMerge`) compares every realistic route choice of each leg across all courses, and leaves out places where either runner is on a path. A leg without a route counts as a straight line.
- Stretches shorter than `modMin()` (40 m unless changed in the card) are left out.
- A suggestion for counterflow is shown only when it is proven. `sgFlow` is a quick filter with straight lines. `sgTrial` makes the change (`sgPut`, the same code as "Use this") on copies of controls, courses and routes, and `sgProof` runs the whole counterflow check there with every route choice. It is turned down when the two sides still meet at the place, when a new likely place comes up, or when the number of places grows. Routes are found with the speeds of all classes on the leg (`autoForSets`), so the result after "Use this" is the one that was promised. The search stops after 30 s with something found and 50 s without.
  - Realistic: at most `settings.modSlack` % slower than the fastest passable route of the leg (20, as in the route search), at the speed of each course that runs the leg. A route with "Use in total" always counts as likely.
  - Less likely (`rare`): one of the runners needs a route more than `MOD_LIKE` (5) % slower. These have white markers, lists of their own here and in Check, and are left out away from controls, or when the losses of the two runners add up to more than the limit. 5 is a judgement, not measured.
  - `modMerge` keeps one place per pair of legs at a control, with the choices most runners take; the other combinations are in `alts`. An OK mark set on a less likely place (`r:1`) no longer hides it when the likely choices meet there too.
  - The course check uses the same places. A less likely one counts half when a suggestion is judged, and a suggestion may turn a likely place into a less likely one; its text says so.
- Course check (`sg*`): a control used on other courses is never moved, and no control comes within 30 m of another, or 60 m at a similar feature.
- Relays (`rlBuild`): what lies between the controls that all chosen courses share is a fork. Each fork is shared out in the team, chosen for each leg (`fk[key].by`) or follows another fork (`fk[key].as`). Shared-out forks run through all shifts first, and then, when the relay has `mix`, through other orders of the alternatives. Relays without `mix` (before Dec 28, 2026) keep their table, because maps may be printed. `rlFair` compares the legs a whole team runs.
- The courses the runners get are ordinary courses made by `rlMake`; a course with the same controls is used instead of a new one. `rlNow()` holds all relays as they are now and is kept until a course or relay changes.
- Team numbers and names: `rlTeam(rl,t)`. `rlJobs(o)` gives the print a job for each runner, with `team`, `leg`, `tname` and `rcls`. In layouts: {team}, {leg}, {teamname}.
- Runners and load: `ldOf` = the typed runners and the relay runners on a course. In `ldPeaks` the first legs start together, and a runner starts when the one before is expected in, with the spread added up.
- Check: the courses of one relay count as one course (`sgUnits`), and a suggestion changes all of them or none.
- Relays are not written into .wcd as relays, only as the courses made from them. IOF XML has them as TeamCourseAssignment, and the courses have the relay as CourseFamily. Test: tests/map-tab/t61.js.

## Runners and load on the controls

- Window "Runners and load" (`openLoad`, Edit menu, Classes and Check). First page: courses, classes and expected runners. Second page: the load on each control.
- The numbers are kept in `classes[course]`: `nc` (class key -> runners), `n` (runners without a class), `s0` (minutes from the first start of the event), `iv` (minutes between starts, 2 when not set) and `off` (the course does not count). `ldKey` makes M21E and H21E one key, and `ldNum` finds the number of a class that has moved to another course. Write them with `ldPut` or `ldSet`, not `clsSet`: that marks the classes as changed and a new map file would be written.
- They follow the map in O-Studio's own data (saved state, versions, routes file). They are not written into .wcd, .omap or .ocd. IOF XML gets `numberOfCompetitors` on courses and classes.
- `ldTotals` is a plain sum. `ldPeaks` estimates the busiest 5 minutes: starts one by one, time to the control from the chosen routes with the speed of the course, spread as a normal distribution with 20 % of that time (`LD_SD`, a guess). A leg without a route counts as a straight line through ordinary forest.
- `ldDraw` shows the runners as discs on the map (View menu). Check uses the same sums for its limit on runners (`sgMaxR`).

## Control descriptions

- Kept on the control: `d = {C,D,E,F,G,H}`, and `Z` (way to the finish) on a finish. Symbols are in `DSC`, with Purple Pen's numbers from the 2004 edition. The comment above `DSC` says how they relate to the 2024 edition. Saved work uses these numbers: never change them.
- Lines across the sheet (taped route, mandatory crossing, way to the start) are kept per course in `co.ins`, with the leg as the key. Map flips and map exchanges are not lines but part of the course, see "Map flips and map exchanges".
- `dsDraw` draws the sheet for the screen and for PDF, with thick and thin lines as in the sample of the specification.
- Crossing, junction and between need two features: the picker fills column E with the feature of column D when it is empty.

## Map flips and map exchanges

- `co.fl = [{c, n, t}]`: at the n-th visit (from 0) to control `c`, the map is flipped (`t: 'f'`) or exchanged (`t: 'x'`). `co.seq` stays a plain list of control codes. `flTidy` runs after every edit and drops the flips whose control has left the course. An older line of kind 15.6 in `co.ins` is turned into a flip by `flOld`.
- `coParts(co)` gives the parts, each a copy of the course with its own `seq` and `whole`, `part`, `parts`, `at` (where it begins) and `no0` (how many controls come before it). The control of the flip is on both parts, and the numbers go on. A start point inside a course also begins a new part.
- On part 2 and later, the first control has its circle with the start triangle inside (715). Its size, as large as fits in the circle, is a choice of this program. Part 1 ends with the flip row in the descriptions.
- `.wcd`: the last byte of each control entry in a course is 0, or 1 for a map exchange, 2 for random order and 3 for a map flip. This was worked out from files, not from a specification. `wcdProp` reads it, and `wCourse` writes 1 and 3.
- `.omap`: a `flips` tag beside the course's other tags. `.ocd` and IOF XML do not hold flips.
- Printing: a page for each part, or the whole course on one page (`o.whole`, or "whole course" in the print window). Test: `tests/map-tab/t39.js map pc|phone`.

## Menus at the top left

- `MENUS` holds File, Edit, View, Tools and Help. Each menu is a function that returns its items when it is opened: `[name, shortcut, what it does, can be used now, is on]`, or `0` for a line between groups. `mTile` makes an item from a button in the left column, `mKey` one that presses a shortcut key.
- The row lies in `#top`, so the map keeps its height; the open menu (`#mdrop`) lies over the map. On the phone the row is at the top of the "Menu" box, without Tools and shortcuts.
- A new shortcut goes in three places: the key handler, `KEYS` (the list under Help) and the menu item.

## Showing and hiding course symbols

- The button "Show" (`#symb`) in the Courses tab opens the list `#syms`: forbidden areas, crossing points, comments and so on. The Routes tab has no button or key for it, but follows the choice. Hiding changes only what is drawn, not the route times.

## Undo and shortcut keys

- `undoAny(re)` undoes or redoes the last change in the open tab: `mtUndo` (Map), `edUndo` (Courses) or `rtUndo` (Routes). Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Z, the buttons and the Edit menu all call it.
- Routes: `autosave()` and `updateLabel()` call `rtNote()`, which compares the routes, heights, classes and OK marks with the last look and keeps the earlier state when they differ. A new kind of change in Routes only needs to end in `autosave()`. `rtReset()` empties the list when a map is opened.
- In the key handler `press(id)` uses a button only when it can be seen, `go(id)` also when the open tab does not show it.
- Keys are read by the sign they give (`e.key`), so they follow the keyboard's language.

## Bends in the lines between controls
- `bends = [{on: '45>46', pts: [[x, y], ...]}]` in map units, beside `gaps` in `objDoc()`, so undo, versions and backups have them. A bend belongs to the line in every course that has it, as in Condes, and in the other direction too, unless that has an entry of its own (`pts: []` is straight). Read with `bendPts`, change with `bendSet`.
- `legPath(a, z)` is the way of the line for everything that follows it: drawing, print, gaps, hits, notes, `.wcd`, `.omap`, `.ocd`. Places on it are distances from the first control (`legAtT`, `legCut`, `legNear`, `legRuns`). `legLen` is the length: course length, leg lengths, descriptions and IOF XML follow the bends, as in Condes. Found routes and running times do not.
- The tool (Bend, key K, `bdDown`, `bdDrag`, `bdDrop`) puts a point where a line is dragged. A point that is let go on the line between its neighbours goes away. Dragging a line without the tool still puts a control in, and `legSplit` shares the points between the two new lines.
- The points stay where they are when one end moves. When both ends move together they come along. Deleting a control deletes the bends of its lines.
- In a `.wcd` the points stand in the record of the line, all with the number 1 (`wLegNow`, `wBends`). Less than 0.15 mm off counts as straight. The form is from a file made in Condes 10, where such a line stands in a second list behind the first (seemingly for one course only). O-Studio reads and writes the first list and leaves the second alone. A saved bend has not been looked at in Condes yet.
- In `.omap` the bends are a tag beside the gaps, and the lines are drawn with their corners. `.ocd` gets the drawing. IOF XML has only the lengths.

## Gaps in circles and lines

- `gaps = [{x, y, r, on}]`: small round erasers at fixed places on the map. `on` is the one circle (`45`) or line (`45>46`, in every course that has it) that is cut; what crosses there stays whole. A gap without `on`, from older versions, cuts everything it touches. `gpOutline` and `legRuns` work out what is left each time, so a gap stays in place when a control moves and has no effect once nothing passes it.
- Course lines stop 0.35 of the circle's radius before the symbols, as in Condes (`legSp`). They are never cut automatically at numbers, circles or other lines.
- A tap cuts 0.17 of the circle's radius to each side, about 20 degrees of a circle. After Smaller or Larger the next tap uses that size.
- Circles are measured at their print size, `crR()`. One drawn larger, as when the map is zoomed out, gets its gaps in the same directions.
- Used on the screen, in print, in `.omap` (the list is a tag on the first object) and in `.ocd` (cut lines). Gaps in lines and control circles are also written to `.wcd`.
- `gpSel` picks the gaps that apply to one circle or line.
- As in Condes, a start or a finish cannot be cut.
- Dragging along a line or circle with the scissors (`gpDown`, `gpDrag`, `gpDrop`) makes one longer gap, also with `on`. `gpSpan` gives the stretch it takes away now. Its ends can be dragged, and cuts that meet on the same line are joined.

## Moving control numbers

- `co.np = [{c, n, x, y}]`: control, which visit, and the middle of the number seen from the middle of the circle, in 0.01 mm on the map with y up. It belongs to one course. Without an entry the place is worked out when the number is drawn, and the screen and the print each have their own way of doing that. `controls[c].np = [x, y]` is the same for the code of a control that is shown outside the courses.
- Read with `npAt(co, i)`, which also knows the parts of a course with a map flip, and changed with `npSet`. `flTidy` lets the entries follow their control when the course is changed. Lists are replaced, never changed, because a copied course shares them.
- On the screen `drawCourses` notes every number it draws in `numL`; `numHit` finds the one under the pointer. While a number is selected (`edObj.k === 'n'`) it is drawn as it is printed, without the code. A finger must select it first.
- `.wcd`: the place stands in the long form of a control's entry in the course, behind `W_NUM`, which differs between Condes 10 and 11 (`wNumAt`; with several canvases it is that of the first). The point is the middle of the number. The codes outside the courses are not written. `.omap` has both in its tags, `.ocd` only draws the codes.
- Edits saved on a device before places were read still belong to their file (`edLoad`).
- Test: `tests/map-tab/t63.js pc|phone`.

## Moving controls in Courses

- `edDown` decides what a press begins (`dragC`): with the mouse a control, a point symbol, or a selection box (`box`); with a tool the click counts where the button is let go (`put2`). The scroll button and the Move tool (`pan`) always leave the press to the map. A finger must first select a control, and otherwise moves the map.
- `edPress` finds the pressed control: within 18 pixels of the middle, or anywhere in the circle when it is drawn larger, unless a point symbol or line is right under the pointer.
- With a course chosen only its own controls can be moved (`edOwn`): others can be selected, described and added to the course. With All controls every control can be moved. A control that several courses use moves in all of them.
- `edMul` holds several selected controls (box, Shift or Ctrl + click); `edSel` is then empty. Dragging one moves all by the same distance, without settling on features, as one undo step.
- Hide other controls (`edOnly`, key O, on from the start, kept on the device): `edSeen` says which controls are drawn and can be pressed. A new control within 5 m of a hidden one of the same kind uses that one.

## Unused controls and new numbers

- Edit > Delete unused controls… (`edDelUnused`) lists the controls, starts and finishes that are on no course (`edUnused`) and deletes the ticked ones as one undo step. Crossing points are symbols and stay. Relays take their controls from courses, so those count as used.
- Edit > Renumber controls… (`edRenumber`) gives all controls new numbers without gaps, from 31. `edPlan` makes the list that is shown first. Starts and finishes keep their codes, and their codes are not given to others.
- `edFlips(n)` says whether a number is another control number when read upside down: only the digits 0, 1, 6, 8 and 9, not the same number turned, and above 30 (66, 68, 86, 89, 98, 99, 106, 161...). New controls (`edNext`) skip these too. The IOF rules ask for such codes to be underlined, with 161 as the example, and for no numbers below 31.
- `edCodes(M)` changes any number of codes at once, so two controls can change places. Everything that names a control by its code must be handled there: courses, lines in the descriptions, map flips, routes, gaps, counterflow marks, legs waiting for a search. Warnings marked OK and legs without a way (`edCodesKept`) are outside undo, so undo finds the changed codes by place (`edCodesDiff`). Notes follow by place (`nLink`). A single rename uses the same function.
- `edFixed()` finds controls that a course of the open `.wcd` uses in a way O-Studio does not show. They are neither deleted nor renumbered, because such a course is saved as it stands.
- Saving a `.wcd`: `ren` holds new code to old code. A new control that has got the code of an older one is entered there as unknown, so that it does not take over that one's data. The controls are put in the order of their codes when the file had them so.

### A control between two others

- `edLeg` is the chosen line of the course (place `i`, its controls `a` and `b`). `edRefresh` drops it as soon as those no longer fit or something else is selected. `on`: the next tap puts a control in it.
- Ways in: the mouse drags a line (`dragC.leg`); a finger first taps it, then drags it or presses "Insert a control"; the + between two rows of the course's list (`edLegFrom`). Shift or Ctrl from a line still draws a selection box.
- `legAt` decides what letting go does, and is used both for the picture (`legDraw`) and for the change (`legPut`): use a control, make a new one, or nothing.
- `legIns` is true meanwhile, so controls that are hidden with Hide other controls are shown.
- Condes does it with a button, a click on the leg and a click on a control or the map. The result is the same.

### Several courses at once, colours, and a paler map

- Courses and Routes work the same way, and share the code. New things that make sense in both belong in both.
- The chosen course is `curC()`: `edC` in Courses, `rtC` in Routes. It goes along when the tab changes. `active` holds the courses that are shown. In the menu the name chooses (`coPick`) and the eye shows or hides one beside it (`coEye`). `coPick` keeps the others when the chosen course was already among several shown, and otherwise shows that course alone.
- No course chosen or shown means all controls. With one, `edHides` hides the controls beside it unless Hide other controls (`edOnly`, key O) is off. The tools that put a control in a course, and inserting, show them all.
- Moving, inserting and other changes look at `edC` only. The chosen course is drawn last, and the others a little paler.
- Measure (key M) is the same in all three tabs: `measDraw` and `measBar` make the picture and the buttons. In Map it is the tool 'meas'; in Courses and Routes `msOn` takes the taps before anything else, so nothing is selected or moved. Choosing another tool, another tab or Esc ends it. A private note is on U, so that M means one thing.
- The buttons under "Course" (`#cogrp`) are one group that `syncMode` moves to the open tab. The panel is made by the same functions: `coHead`, `coRow`, `coList`.
- `coCol(k)`: a course shown alone has `PURPLE`, the colour it gets in print; several at once have a colour each from `COLORS`. Use it wherever a course is named with a swatch.
- Dim the map (key D, kept on the device): `dimSync` sets the opacity of `#mapwrap`, which holds only the map. Never in the Map tab, in print or in files.

## Round menu and tool icons

- `qmShow` draws the menu; `qmCourse`, `qmRoutes` and `mtTab.menu` choose its tools from what was pressed. It opens on right click, or when a finger is held still for half a second (`qmHold`).
- Mouse, all tabs: pressing the right button opens the menu at once (`qmR`), `pick` finds the tool in the direction of the pointer, and letting go chooses it (`qmLet`). Without movement the menu stays open for a click. The right button never moves the map; the scroll button does. In Map and Courses the left button draws a selection box where there is nothing to grab, so there is a tool that moves the map (`pan`, H in Map). A finger moves the map as before.
- While something is being drawn in the Map tab a right click finishes the drawing instead (`mtTab.hold`).
- `IC` holds the icons, drawn for O-Studio. The buttons in the Courses tab and the menu share them.

## Centring controls

- Functions `ct*`. `ctLook(q, d)` finds the map feature that a description `d` names near a place `q`, and says how far off it is. `ctOf(code)` does it for a control and adds whether it may be moved.
- `CT_SYM` goes from description number to map symbols, `CT_SAY` the other way. Point features: the symbol's own point. Short lines and small areas: the middle. Long lines: only places that can be named (`ctMarks`): crossings and junctions with other lines, ends, and bends of 45 degrees or more; for cliffs and earth banks up to 100 m also the middle. Junctions and crossings: where the lines meet. Column G picks the side, part, corner, tip or end.
- Hills and depressions are closed contours, also when they are drawn in pieces. Spurs and re-entrants are one point on each contour, the outermost point of its bend (`ctTip`). A control anywhere on the line through those points counts as standing there, within 5 m instead of 0.2 mm on the map.
- Without a description the nearest feature within about 10 m is a guess, and is never part of "Centre all".
- `alt` in the result is what the Centre buttons offer: the nearest of each kind, single things first (`pt`: point symbols, junctions, small rings), from 0.3 m (`CT_ON`) to 15 m. The tolerance of 0.2 mm is only for the Check list, never a reason to offer nothing. A line that passes under the control must not hide a point symbol beside it.
- The smallest hill, depression, marsh and earth bank are point symbols with a contour, marsh or bank number (`CT_MIN`). Point symbols with the map's own number are "symbol", unless they are purple.
- `ln` marks a candidate that is only the nearest place on a line, an edge or a slope. It tells whether the control stands on the feature ("on the ditch"), but nothing may ever centre on it or settle on it. `side` in the result: beside such a feature with no place to centre on close by; Check lists it without a Centre button.
- Two lines on top of each other, such as a path in a ride, do not meet all along: `ctMeet` only counts where they part.
- `ctSnap`: a control that is dragged or put down settles on a place it can be centred on within 12 pixels and 10 m, point symbols and junctions before ends, bends and slopes. Alt turns it off. Test: tests/map-tab/t62.js.
- A control that several courses use can be centred with its own button, which says how many courses change; the text and the message name them. "Centre all" leaves those controls out.
- Not found on the map: saddle, terrace, broken ground, narrow passage, firm ground, copse, charcoal burning ground. "Upper part", "lower part" and "foot" do not change the centre.

## Descriptions from the map

- `dgFind(q, reach)` lists what the map shows at a place as whole descriptions, the likeliest first: `{d, x, y, off, w}`, sorted by `off` (metres) + `w` (how unlikely that kind is). The first one is `sure` when it is within 0.2 mm, has a low `w`, and the next feature is clearly behind. `dgOf(code)` gives the at most four worth showing.
- Column C is only set when another one of the same kind is within 0.6 of the circle's radius. Column G comes from the shape (end, corner, tip, edge, part, between, foot of a cliff). The side of a point feature is never guessed: where the circle stands says nothing about it. Heights are never guessed.
- `DG_SAY` holds words that setters use and `CT_SAY` does not: a small crossable watercourse is a "minor water channel", a narrow strip of thicket a "thicket".
- Shown on the selected control ("Use: ..."), in the description window (`ctDesc`) and for a whole course or all controls (`dgAll`, one undo step). A description that is there is never replaced without a tap on another one.
- `dgFit(q, d)` says when a control does not stand where its description says. When it stands on something else (`on`: a point, junction, end or small ring within 0.2 mm), the described feature only counts if it is as close. Otherwise it is silent when the map cannot settle it: features that are often not drawn (`dgSoft`) only count when the map clearly shows something else there. `DG_FAM` holds the few descriptions that setters mix for the same symbol (hill and knoll, depression and small depression, track and ride); small depression and pit are not among them. Special symbols (`DG_ANY`) can be nearly anything. Shown on the selected control, in the course's list and at the top of Check (`dgRender`). OK there counts until the control or its description changes.
- Starts follow the same rules (`edFt`): suggestions, the warning, centring, and settling when dragged. A start without a description is never in Check, and the distances between controls are not used for it.
- A short stroke of a contour that starts on a closed contour counts as a slope line (`ctFeats`): inside the ring it means a depression. This is only used for controls, not for the climb of routes.
- Tests: tests/map-tab/t33.js and t34.js.

## Map tab

- `MD` holds the objects of the opened file and is never changed. `FW` holds the fieldwork: new objects, corrected copies and a list of hidden objects.
- Drawing: `mtHow()` is point by point with curves, 90° 45°, freehand, rectangle or circle (`mtShapePts`). Each is a tool of its own (`mtSetHow`): only one is on, and choosing another tool ends it. A rectangle and a circle are always closed, as a line too. Freehand only has a key (Q) and is what a pen does.
- Curves are drawn as in OpenOrienteering Mapper (its `draw_path_tool.cpp` was read for the behaviour, no code was taken): a click is a corner, press and drag gives the line a direction at that point, and a piece is curved when both its ends have a direction. The length of the handles is 0.39 of the distance, not the length of the drag (`mtCurve`). Pressing on the last point again and dragging makes a corner with a new direction. With a finger it is the same: one finger draws, two fingers move the map. Differences: snapping is a switch, not Shift.
- Course symbols: `drawOv` leaves courses, their symbols, comments and routes out of this tab. Symbols 7xx of the map file (`mtCrs`) are not offered or picked, and colours that only they use (`mtCrsCols`) are not shown. Nothing is removed from the file.
- Ctrl (`mtCtl`, also Cmd) while drawing: `mtRay` keeps to 0, 45, 90... degrees from the piece before (`mtBaseA`), and the first piece to horizontal, vertical and 45. While a point is dragged it always counts from horizontal. Thin help lines (`mthelp`) show the directions while Ctrl or the 90° tool is in use; they are only on the screen.
- Enter closes the drawing (`mtFinish(true,true)`), a right click, a double click and Finish leave a line open. With the 90° tool Enter ends in right angles: `mtSqClose`, and `mtSqEnd` when the last side runs at 45 degrees.
- The selection box takes everything that touches it (`mtTouch`). The 90° tool uses the same function from the direction of the first side, with right angles easier to hit than 45; `mtSqClose` makes the last side of an area fit.
- Ctrl and a click on an object before drawing, or the button "Take a direction…" (the way on a phone), takes its direction (`mtDirA`): the first side follows it or goes in steps of 45 degrees from it, the others too while Ctrl is held. A point symbol that can turn is placed in that direction. It counts for one object. Ctrl where there is nothing to take a direction from works as above.
- Shift while drawing (`mtShf`; on a phone the switch "Snap and join", `mtJn`) snaps even when Snap is off, and `mtAddJoined` makes the new line one with the lines whose ends it starts or stops at, or the new area one with the areas it was snapped to. Only with the same symbol; with another symbol, or in the middle of a line, it only snaps. A line that is joined at both its ends becomes closed.
- Other tools (`mtTool`): select, edit line (`seg`), turn, resize (`size`), fill, measure, trace.
- Select: Shift or Ctrl and a click adds an object or takes it away, and with a drag adds what is in the box. On a point of the selected object Ctrl deletes the point. Dragging what is selected with Ctrl moves it horizontally, vertically or at 45 degrees (`mtMoveP`).
- Arrow keys (`mtNudge`) move what is selected by 0.1 mm on the printed map, with Ctrl (or Cmd) by 0.01 mm, in the directions of the screen. Presses less than 1.5 seconds apart are one step in Undo and are counted from where the objects were. Not while something is drawn, in a text field or on a slider.
- Cut (`mtPend` is `cut`, stays on until Done): a click cuts a line in two (`mtCut`), a drag along it takes out that stretch as in Mapper (`mtCutDrag`, `mtCutDo`), a drag from edge to edge divides an area along a straight line (`mtCutArea`). In Mapper that line can have corners; not here.
- Measure: a short right click is Done (`fin`, `done`). Held, or moved, the right button opens the menu as elsewhere.
- Edit line: `mtSegAt` finds the side under the pointer, `mtSegMove` moves both its points. A click without a drag (`mtSegTap`, `mtBend`) makes the piece curved or straight; Ctrl and a click on a point deletes the point, in Select too. "Keep angles" (`mtOpt.keep`, Ctrl turns it around while dragging) moves the side parallel and lets the sides next to it grow or shrink.
- Resize does nothing to point symbols and texts: their size belongs to the symbol. Several of them move apart.
- Tools that need an object (`MT_ASK`: change symbol, fill object, direction, connect) ask for it when nothing is selected: `mtPend` is then `ask:` and the name.
- Fill: `mtRegion` draws all lines and edges into a grid of squares, floods it from the tapped place, does it again finer, and then replaces the edge of the squares by the pieces of the real lines (`follow`), so curves stay curves. Contours, form lines and technical lines (6xx) do not close anything off. Line ends up to 2.5 m from another line count as closed. Islands from 60 m² become holes. When the place is exactly one existing area, that area gets the new symbol instead. When that finds nothing, lines drawn in O-Studio are tried once more with contours counted and gaps of up to 9 dots on the screen closed. A click on an edge takes the place beside it.
- Connect: lines at their nearest ends (`mtJoin`), areas that touch or nearly touch (up to 1.5 m) by `mtUnion`, which uses the package polygon-clipping and puts the curves back. The first object keeps its symbol, and a line its direction.
- Symbol window: `mtPaneSym`. It is only built again when `mtSymKey()` changes. The colours are a page of their own (`mtPaneCol`, `mtColRows`). Hiding a colour sets a class on its group in the drawing (`mtColDraw`), only in this tab; the file, field sheets and prints keep every colour. Symbols with all colours hidden cannot be picked or snapped to (`mtSymHid`).
- IOF symbol sets: `IOF` holds all map symbols of ISOM 2017-2, ISSprOM 2019-2, ISMTBOM 2022 and ISSkiOM 2019 (no course symbols). The data is the text in `<script id="iofdata">`: JSON, gzip, base64, made by `tools/make_symbol_sets.py`. `iofReady` must be awaited before a map is read. Symbols the map lacks have keys such as `ismtbom:819`, so that numbers with different meanings in two sets do not mix. `iofJoin` finds the map's own symbol for each one, `iofCols` its colours (matched in printing order), `iofSize` the size for the map's scale.
- When saving, `iofPlan` adds only the symbols and colours that were drawn with: `iofOmap` for `.omap`, `iofOcd` for `.ocd` and `.wcd`. New `.omap` colours need `<spotcolors>` when the file has spot colours, or Mapper hides them. New `.ocd` symbols need an icon.
- After a map edit, set `AN=null; anGeo={}`, or the analysis uses the old map.
- Routes after a map edit: `mtChanged` works out all numbers again. `mtDiff` gives boxes around what changed, and `staleLegs` queues the legs whose search area (`autoMargin`) meets one, when they have automatic routes or had none that was passable. `edWork` searches them in the background; it waits while the Map tab is open. Drawn routes keep their line. The switch Live (Courses tab) turns this off too.
- Boxes not searched yet are kept in `localStorage` (`wcdviewer.refind.<file>`), so that closing the page leaves no old routes behind. `rtSwap` puts the new routes into every undo step of the Routes tab; an undo step of the Courses tab knows how many changes the map had (`g`) and queues what came later.

## Backgrounds to draw from

The block "BACKGROUNDS TO DRAW FROM" in `app.src.html` (functions `bg…`) lays files under the map in the Map tab. The files stay in the browser (IndexedDB, with the scans, per map) and are never part of the saved map or of a version.

- **Reading:** pictures, TIFF and GeoTIFF (UTIF), PDF (pdf.js), SVG, DXF, SHP with DBF and PRJ, GeoJSON, KML/KMZ, GPX, world files, and `.zip` with any of them. DWG is not read: the app asks for DXF. `lib/` holds pdf.js and UTIF next to the page, 3.2 MB, and is loaded only when such a file is opened. The PDF worker runs in the page itself (`globalThis.pdfjsWorker`), because an artifact may refuse a worker.
- **Two kinds:** a picture, or vector data in layers (`s.v.L`). Lines of a PDF are read as vector data too, so its lines can be snapped to and drawn.
- **Placing:** files with known coordinates go in place when the map has coordinates: UTM, DKTM, Kp2000, SWEREF 99, web Mercator and degrees. Others are placed by hand: move, turn, size, matching places, a known distance, or the scale of the drawing (read from the text of the PDF when it is there).
- **DXF and world files of pictures:** the system is seldom named. `bgCands` tries the systems in `BG_SYS` (the map's own first), metres before the unit in the file, which is often wrong, and swapped axes. What lands within 5 km of the open map is used (`near`). Otherwise the systems that give a place in Europe are offered in `bgAsk`: lay it there, start a new map at its place, or place it by hand. Small numbers are a drawing with its own coordinates, such as a floor plan. `bgDxfCrs` reads a system named in a comment or in GEODATA. The person's choice is kept per file in `bgSysOf`.
- **Very large photos:** browsers do not open pictures of several hundred million dots. `bgJpeg` reads an ordinary (baseline) JPG row by row, makes every 8 dots into 1 to 8 with a smaller inverse DCT, and keeps only the part under the map (`bgBigJpeg`): at most 40 million dots on a computer, 16 on a phone. Progressive JPG and PNG go through the browser, with a message when they are too large. A large photo without its `.jgw` leads to a question for that file (`bgAskWld`).
- **Drawing:** "Draw as…" makes a whole layer into objects. Trace (K) takes the line or area at the pointer: vector data as it is, pictures by colour (`bgFill`, `bgFollow`). Snap also catches the background.
- **Walls:** `bgWalls` works on a raster. Solid walls: what is thick enough. "Walls are two lines": the narrow rooms between two lines are filled. The middle lines (`bgGraph`) become walls, straight and at right angles when chosen; windows are closed, doorways stay open; stairs are found as rows of parallel lines; small filled dots are pillars. What borders the outside (`bgOutside`) is an outer wall. The result is a preview, and one step of undo.
- **Limits:** tried on made-up plans only. The program cannot see which way stairs lead (all become 1206, up), and door arcs, furniture and measurement lines can turn into walls or gaps.

## From a picture to a map (beta)

"Turn into a map…" on a picture under Background makes objects and a course from a scan, photo or PDF page of an orienteering map (block "FROM A PICTURE TO A MAP AND A COURSE", functions `rv…`). It runs only after the person has confirmed that the map is their own or that they have permission. Nothing leaves the device.

- **Size:** everything is measured in dots per mm on paper (`q`), at most 10. It comes from the size of the picture and the scale it was printed in (or from the PDF). Under 2.5 it refuses, under 5.5 it warns.
- **Areas** (`rvAreas`): the paper is made white (`rvWhite`), each dot gets a colour class, and the limits between the tints of green and yellow come from the picture's own tints when they stand out (`rvLevels`). Thin things are taken away by opening, each dot becomes what most known dots around it are, and specks go to their neighbour (`rvSmall`).
- **Lines** (`rvInk`): with the area colour known, a dot is compared with each ink lying opaque on it and printed over it (multiplied). This is what tells purple from black on dark green. Contours and streams are then thinned and joined where other things cross them (`rvTrace`, `rvJoin`); thick contours become 102.
- **Whole lines** (`rvWhole`): contours and paths go on under the course, numbers, symbols and each other. Every pair of loose ends is tried with a smooth curve between them. What a mm of it costs depends on the dot: little where something printed on top hides the line, much over empty paper. The curve may not cross another line of the same kind. The surest pairs are joined first, then dearer ones. `rvKinks` first cuts lines at sharp turns, because two contours that meet at the edge of a course line look like one with a sharp turn. Where lines lie close, only what is darker than its surroundings counts as line (`rvTrace`).
- **Thickness** (`rvThick`, `rvDips`): thick contours (102) and form lines (103) are told from the others by their thickness against the middle one, and form lines also by their gaps.
- **Course** (`rvCourse`, `rvOrder`): votes for circle centres over many radii give the one size the circles have; then double circles (finish), a triangle (start) and straight lines between them. The order follows the lines from the start; legs without a clear line are guessed and shown dashed. No lines at all: only controls, no course. A circle that the edge of the picture cuts through is judged by the part that is there (`inn`), more strictly. The colours come from before the sharpening (`K.soft`), which thins the purple.
- The result is a preview (`bgW.rv`). Map objects are one undo step in Map, the course one in Courses. The objects are marked as generated, not as the person's own drawing.
- **Black** (`rvBlack`): sizes are compared in mm on a 1:15 000 map; `f` is how much larger the map's scale draws them. Round spots are boulders by their diameter; spots in a row are dots of a line. North lines go first (`rvNorth`). The rest is thinned and joined over the gaps of dashes. `rvMeasure` walks along each line and notes its thickness, every dash and gap, and the marks beside it. `rvStyle` compares each dash and its neighbours with the symbols in `RV_DASH`, so a line can change from road to path along the way. Marks every 0.5 mm make a cliff, two thin lines beside each other a wide road (`rvMend`, which also mends paths at junctions and drops frames and tables).
- **Sharpening** (`rvSharp`, `rvEdges`): before the inks are told apart, the picture is made sharper, and the softer its edges are, the more. Lines close beside each other then stay apart. Too much breaks pale lines, so there is a limit. The thickness and the gaps of a contour are read from the picture as it was (`K.soft`), because sharpening evens them out. Dark red is found before sharpening too (`rvRed`).
- **Dots per mm:** a picture is read with 10 to 12 dots per mm, and with 14 when it is small and sharp. More dots do not help a soft picture (`rvRun`).
- **Under the course:** brown under see-through purple shows as dark red, and counts as contour there (`K.U`).
- **Crossings:** where several roads cross close beside each other, the crossings count as one (`rvCross`), and at a crossing a road goes on in the piece that is as thick as itself (`bgRuns`, `thick`).
- **What is no line of the map:** printed words on plain white (`rvWords`), a brown line that follows black nearly all the way (the soft edge of a road, in `rvTrace`), and the bank line of a lake (`bank` in `rvBlack`).
- **Whole paths** (`rvMend`): after the symbols are known, loose ends of paths are joined once more, a doubtful piece that goes on from a sure one becomes sure, and the three thinnest paths (506, 507, 508) along one line get one symbol. Two long stretches of different paths keep their own symbols and meet. The bank line round a lake is no path.
- **Inks** (`rvInk`): dark red, as in the net over a forbidden area, is an ink of its own, so that it is not read as contours. Green hatching on yellow is no contour either. Black bars beside a screenshot are made white (`rvBars`).
- **Uncertain finds:** what fits a symbol badly, and symbols that are easy to confuse (cliffs without marks, walls, fences without clear marks), goes to `R.S` instead of `R.B`. They are orange in the preview and are only added when tapped (`rvTap`) or with "Approve all".
- **PDF with vectors** (`rvVec`): `bgPdfLines` also keeps a raw list `v.R` (colour, thickness and dashes in mm, order, cut to what shows). Areas, contours and streams are taken straight from it, sorted by colour (`rvTone`). The black objects are painted alone at up to 20 dots per mm and go through `rvBlack`, so it does not matter whether a dash is a dash, a piece of line or an area. The course is searched for in the purple objects alone. Each part is used only when it holds most of what the rendered page shows, so a map that is a picture in the PDF is read as a picture. A PDF can show an area on top that the map's colour order draws below, such as yellow over green: `rvHide` finds the areas that would hide it, and those are cut to what the PDF shows (from the dots, so slightly less exact). Backgrounds added before Dec 31, 2026 have no raw list: add the PDF again.
- **Small symbols** (`rvMarks`, `RV_MARK`, isom only): each symbol is drawn as the open map draws it (`rvStamp`; `rvGrown` says how much larger than for 1:15 000) and compared with the ink of its colour (`rvSeek`: correlation, dots under other things left out). `RV_FIT` holds what makes a find sure; sure ones are taken out of the green and the black before the rest is read. Trees and bushes (417 to 419), knolls and pits, wells and springs, and some black ones. Green is the amount of strong green in each dot (`rvGreen`), because pale green areas lie under it.
- **Undergrowth** (`rvStripes`): thin upright green lines. Their distance says 407 or 409; a narrow strip between two pieces belongs to them.
- **Fences, walls and cliffs** (`rvFence`): `rvMeasure` also notes round spots on a line. Marks on one side make a fence, two and two an impassable one, spots a wall. Clear ones are sure, the rest suggestions.
- **Broken contours:** two ends are joined more readily when they are equally thick (`rvOdd`).
- **Control numbers** (`rvNumbers`, `rvNumbered`): digits of three fonts are compared with the purple ink near the circles, after circles and legs are taken away. The height comes from the pieces that are shaped like digits. A digit that fits two shapes almost as well (half hidden by a road) is not said, and neither is a number with something unread beside it. "5-77" is order and code: the order says which circle it belongs to, otherwise the nearest one. Only codes from 31 up are used. Controls without a read code get new ones.
- **Not read:** descriptions, bent legs, several courses in one picture, and small symbols that are not in `RV_MARK`. Undergrowth and marsh are taken only when their lines are upright and level in the picture. The scale must be right, because symbols are told apart by size.
- **Tested** (`t86.js`, `make_picture.py`) on an invented map: clean, as a made-up scan and as a PDF. Never tried on a photo of a real paper map, or on a PDF made by OCAD.

## A finished indoor map from a PDF

The same button, "Turn into a map…", on an indoor map (functions `ri…`, called from `rvRun` when `bgIndoor()`). Only PDFs with lines: a picture or a scan of an indoor map is refused with a message.

- `riRead` works on the raw list `v.R` in mm on paper. Colour (`RI_COL`: ISInOM 2027 and the older draft, told apart by the light brown floor), thickness and shape (`riShape`) decide the symbol. `f` is 500 / scale. If no wall has the thickness that goes with the scale, `f` comes from the thickest wall instead.
- `bgPdfLines` keeps the clip shape of a filled piece as `o.q`, so hatched areas get their exact outline (`riHatch`). Objects wholly under a later opaque area are dropped. The frame, white boxes with a table, and the white box in a corner of the frame are left out.
- **Course** (`riCourse`): exact circles and triangles, then `rvOrder`. `riNumbers` takes the order from the printed numbers and the codes from the description table. Legs that leave the sheet are guessed and dashed.
- **Stairs:** `riLinks` adds a line (1299) for stairs that `inLinks` does not pair, by the same letter beside them (`riLetters`).
- **Suggestions (orange):** old pink areas (1222) and old thick green lines (418).
- **Not read:** texts, such as level names and stair letters; parts of a course on another page (read page by page). Older maps where the symbol had another origin land about 20 cm off for small things such as toilets.
- Test: `t96.js pc|phone` draws an invented building with every kind of symbol and a course, prints it as a PDF, reads the PDF and compares.

## Indoor maps from floor plans

The block "floor plans" in `app.src.html` (functions `fp…`) makes a whole indoor map from the plans that lie under it. New map > Indoor > "Make it from floor plans…", or the button in Backgrounds. `fpWant` waits until every plan has its size, then `fpGo` runs.

- **One plan (`fpFloor`), on dots:** the sheet's frame goes (`fpFrame`). Walls come from `bgWalls`; walls drawn as two thick lines are noticed by `fpTwin`. `fpFaint` finds lines that are only a little darker than what lies around them, such as windows in grey. `fpGaps` finds the openings between wall ends: with lines across it is a window and becomes a wall, with a quarter circle beside it (`fpArc`) it is a door and stays open.
- **Inside (`fpInside`):** every line holds the outside back. What is closed off is inside only when there is a wall in at least 72 % of 16 directions, so balconies, legends and the space up to a measurement line fall away. Walls outside are dropped, and the rest are sorted into outer and inner (`fpSort`). `fpAreas` gives the runnable area.
- **Also:** stairs of five steps or more, lifts (a box with a cross), pillars, and furniture (closed shapes of thin lines, all drawn as tables, 1401.1).
- **Layers:** in a DXF with layer names, `fpPix` uses the layers with walls, windows, doors, stairs, pillars and furniture (`FP_LAY`, English, Danish, German and Swedish words).
- **Floors (`fpRows`, `fpAsk`):** the floor is read from the largest text or the file name (`fpLevel`), and the person can change it. Several alike outlines on one sheet are taken as floors.
- **Stairs (`fpStairs`):** flights beside each other are one staircase. `fpAlign` finds how two floors lie on each other. A staircase that is also on the floor above goes up, on the floor below down, on both it is split. Which flight goes up is a guess. Stairs that `inLinks` does not pair get a line (1299).
- **Placing (`fpPack`):** on an empty map the floors are moved close together, with the same staircase at the same place in each.
- The preview changes nothing on the map: tap stairs to change them, tap other things to leave them out. Adding is one step of undo. Objects carry `fp:1`, so that they are not marked as own drawings.
- **Plans in colours (`fk…`):** a PDF from a CAD program keeps its lines (`v.R`), and the colour is the layer. With four or more colours `fkFind` looks at each alone at 24 dots per metre: filled walls, then walls drawn as two lines (closed strips, and `fkPairs`). A colour is a wall colour when its pieces are straight and either make a net of their own, touch the net already found, or stand in a row with everything else on one side (a front between windows). `mem` remembers colours that never were walls, for the next pages. Dark or light does not matter.
  - Doors are quarter circles with a leaf (`fkDoors`); the way through is cut free in the walls. The same circles give the scale (`fkScale`): when the printed scale makes doors about twice too wide or narrow, it was made for other paper, and the window says so.
  - What the walls and the short pieces of a front close off within 2 m, and lines too, is inside. The outer wall goes all the way round it (`fkRim`), with straight sides in the middle of the wall pieces (`fkStraight`).
  - The outline comes out with slopes at recesses, since it is what a ball cannot get into. `fpSides` makes long sides straight and puts a corner, a step or a recess with square sides between them.
- **Square corners (`fpTrue`):** all plans, unless "Right angles" is off. The main directions are found from the walls (up to 8, at least 4 degrees apart, so slanted wings have their own). A wall within 8 degrees of one, and never moved more than about half a metre, is put exactly in it, walls in line become one line, and corners are where lines meet. Walls further off, and rounded ones (three sides that turn 4 to 40 degrees the same way), stay.
  - Furniture is closed boxes of one colour; boxes side by side become one (`fkBoxes`), chairs are too small. Rooms whose text says shaft become 521, lift 1217 (`fkRooms`).
  - Three or more heavy pages at once: only the shapes are kept, packed (`fkPack`), and the pictures are smaller. Before, nine such pages took the browser down.
- **Limits:** walls thinner than 8 cm, plans under about 30 dots per metre, courtyards (counted as floor), stairs with fewer than five steps, rooms with glass on most sides, and door leaves drawn thick. The direction of stairs cannot be seen on a single plan: they are drawn as going up.
- Test: `t95.js pc|phone folder`, with an invented school from `make_plans.py`: every wall, door and window is compared with what is there.

## Impassable things

- A symbol whose number is unknown counts as impassable when its name in the map's own symbol list says so (`namedBar`): the same number can be a barrier on one map and only drawing on another. Not for ISOM 2000 maps.
- Lines are in `A.bar` (category 20), the outlines of areas in `A.edge`. Both are tested exactly, in the analysis (`analyse`) and in the search (`segCost`), so a thin cliff cannot be missed between two samples.
- `lineCat` and `areaClass` say what a symbol number means. An unknown part of an impassable symbol (`307.0`, `301.4`) counts as the symbol itself, so a map with its own numbering is not read as open ground.
- A path opens a barrier only where the path itself goes over it (`passes`, within `PASS_R`). A path beside a fence opens nothing. Forbidden areas and buildings stay closed on paths too. Crossing points from the course open 12 m, never buildings.
- Barriers drawn in pieces with a slit under `BAR_GAP` are closed (`closeBars`).
- A control may stand at a cliff or building: the search first allows only the last 2 m (`CTL_NEAR`), and 8 m (`CTL_FREE`) when that gives no route. A route that crosses something is never offered; a leg may have none.
- Only a part of the map around the leg is searched (`autoMargin`). When that gives no route, the part is made twice as wide, up to the whole map (`autoSearchLeg`), because the way round a lake can be long. The same once when the best route is so long that a way outside the part could be shorter. When one end is shut in (`autoOut`), it stops at once.
- `badRoutes` searches automatic routes again that cross something when a file is opened. Drawn routes are only marked "Not passable".
- Boundary lines (708) block only with the setting for it.
- Out-of-bounds routes (711, a line with crosses; block "OUT-OF-BOUNDS ROUTES", `shutBuild`) may be crossed straight over but not followed, as ISOM 2017-2 says. The crosses are single points, so the closed stretch is worked out: from each cross along its path to the next cross, also straight on over a junction (`SHUT_LINK`), and behind the last cross to the next junction, at most 100 m (`SHUT_END`, a choice, not in the specification). Crosses on no path are joined by straight lines up to 100 m; one alone there closes nothing. A line object 711 in the map counts as it is drawn.
- The closed stretch (`A.shut`) gets short bars across it (`A.ribs`, symbol 711000 in `A.bar`; cells in the raster of a sprint map), 12 m apart. Whoever crosses passes between two of them. The search never touches one; `analyse` allows one alone, so that a drawn route may cross a little aslant. Bars stop before another path and stay out of the way at junctions. Not for indoor maps.
- When a course symbol is drawn, moved or removed, `objStale` compares what is closed with before (`objWas`) and searches the routes near it again on every course, also after Undo.

## Maps the route finder is not made for

Speeds and rules are those of running in the forest. `runKind()` gives '' for a forest map, else `issprom`, `ismtbom` or `isskiom`, from the name of the symbol set, the symbols, and last the scale. Then `rkCard` puts a warning on top of the lists with routes or times, `rkTag` marks each time, and `rkPill` labels the map in Routes. Sprint, MTBO and indoor routes are betas with a softer warning of their own (`SP_NOTE` for sprint). When routes for one of these maps are proven, take that set out of `RK` and let `runKind()` return '' for it, and change the texts on the front page, in New map and in the README.

**MTBO (beta).** Mountain bike maps have their own block, "MTBO ROUTES" (names `mb*`, asked for with `mbOn()`). The search and `analyse()` are those of the forest; only what they read is different: `MB_LINE` and `MB_AREA` (what the symbols of ISMTBOM 2022 and 2010 mean), the `mb*` classes in `DEF_CLS` (riding speeds) and `MB_RUN` (riders, elite only: M21 and W21). The ground off the tracks is closed unless the map allows riding there or Settings allow pushing. A zigzag line (716, 711) closes the track it runs along (`mbShut`). Speeds per track class are the middle of the ranges in the specification. The riders' speeds and the cost of climb are estimates, not measured, so the warning stays (`MB_NOTE`). Not read: one-way tracks (841) and obstacles on a track (717).

## Sprint maps (beta)

- Block "SPRINT ROUTES" (names `sp*`, asked for with `spOn()`). `spBuild` makes one raster of the whole map, 0.33 m per cell (at most 12 million cells): what blocks (`SP_BLOCK`, `SP_WALL`) and what one runs on (`SP_AREA`, `SP_LINE`, classes in `SP_CLS`). Things that cost time to get over are in `SP_CROSS`. `SP_OLD` translates the numbers of ISSOM 2007.
- `spRoutes` cuts a window around the leg and searches with `inFind`, the search for indoor maps, so that corners cost time. The window grows until no faster way can lie outside it. The extra fields `v`, `tc`, `an`, `rad`, `dry`, `same` and `pull` of the window change `inFind` for sprint only. After a change there, run `t22.js` as well.
- `pull` tightens a line from both ends. `spHit` looks at every cell a line touches. `analyse()` looks at samples only, so a pulled line always passes there too. `spSame` drops a line as "the same way" when less than 2 m² of blocked ground lies between it and another.
- The grid measures slanted ways up to 8 % too long, so the first way found is not always the fastest. `vias` in `inFind` therefore looks at every way at most 10 % longer on the grid (up to 60, one through each cell not yet passed), and pulls the best 14 tight before comparing real times.
- `spCell`: found lines go through the very corners of cells. There rounding decides the cell, so a free one next to it counts. Without this many good ways were thrown away as crossing a building.
- Height on stairs (`stairNet`): contours stop at stairs, so stairs without a contour get `STAIR_UP` (0.4, an estimate) m per m, the same for every route that takes them. Up or down, and 0.2 to 0.6, is chosen so that the routes of the leg end at the same height best. Time is not changed. Height also hides at walls and buildings: when the contours of two routes disagree on the height at the end, `extraOf` gives the extra climb as a range.
- Speeds come from the leg times of one race (about 2,400 legs). GPS is metres off between buildings, so it only told which way a runner took. The line and its length came from the map. Found: grass as fast as paved within 5 %, trees and green clearly slower, paving 1.07 times the pace of a forest road, no slowing in narrow places. A corner of 90° costs 1 to 8 m of flat running, depending on how it is fitted: 4 m is used (`spC` in Settings).
- Estimates, not measured: water, obstacles, stairs, low walls and fences.
- Check on the same race: half of the runners took the way O-Studio calls fastest, three of four took one of the ways it shows. The speeds were fitted on that race, so this is no independent test. The warning stays until other races are checked.
- Not known to the search: levels at bridges, one-way or closed streets not on the map, and on which side of a wall a control hangs (`SP_FREE`: nothing blocks within 2.5 m of a control).

## Indoor maps (beta)

- Symbols: `isinom` in `iofdata`, made by `python3 tools/add_indoor_set.py "<the IOF's .omap>" app.src.html` from the IOF Map Commission's own symbol file for OpenOrienteering Mapper (ISInOM, Revision 6.7, CC BY 4.0). The file itself is not in the repository. Run it again after `make_symbol_sets.py`. Numbers have four digits, so code that reads three digits must check that no fourth follows. Sizes and colours are those of the file; the few differences are listed at the top of the tool. One size is an estimate: the 0.65 mm between the dots of a curtain (1106).
- Indoor symbols keep their size at every scale of the map (`iofSize` and `nwOmap`). Until Dec 30, 2026 new indoor maps got them half as large again by mistake.
- `inFresh` gives an `.omap` made by O-Studio before that date the new symbols when it is opened. `IN_OLD` holds a check number for each old symbol; an edited symbol and colours that are not from the old set stay. `.ocd` and `.wcd` files keep what they have. Test: `t82.js`, with `old-indoor-symbols.js` (every old symbol once, made up).
- Codes are compared without the zeros of other programs (`iofNo`: 1771.200 is 1771.2). Furniture drawn as one point (`IN_BOX`) closes the way, the door 1104.1 counts as a door, and the outline of an outdoor passage (1204 as a line) is closed. The arrow 1771.1 points left in the IOF's file and right in our set, so its drawing decides (`inBack`).
- Condes maps may follow an older draft with other numbers (1106 a pillar, 1110 a forbidden area). `iofJoin` therefore compares the names too on indoor maps.
- All floors lie beside each other on one sheet, turned the same way. `inLinks` pairs stairs up (1206) and down (1207): first lines drawn with 1299 (our own symbol, never printed), then the letter beside them (1221), then their place, because the way from a staircase to itself on the next floor is the same for all stairs of two floors. A staircase that is the only one between two floors is linked when nothing else fits it and the floors lie straight above or beside each other. Stairs that fit nowhere are marked "?" and not used.
- Course symbols (`crSize`): the sizes of a sprint map (circle 6 mm), the same at every scale. The IOF's text gives no sizes for them that we could read, so this is a choice.
- Raise `IN_VER` whenever the indoor search gets better. Saved legs without a route are otherwise never searched again (`noFinds()`), so users keep the old gaps. `badRoutes` then searches all indoor legs of a file again once, when it is opened, and goes on next time if the page is closed on the way.
- The Stairs tool (Routes tab, indoor maps only; also "Change links" on the card in Analysis) changes the links by hand. `stL` holds them: `{a, b}` is a link, `{off}` a staircase that may not be linked by itself. They come before the lines on the map and O-Studio's own guesses in `inLinks`, are kept with the routes (`st` in `stateObj()`), are part of Undo in Routes, and are not written into the map file. A change calls `mapStale`, so found routes are searched again. The tool runs on top of the measuring tool (`msOn` with `stOn`), which keeps taps away from the map. Test: `t72.js pc|phone`.
- Heat map (`heatOn`, `heatMake`, `heatDraw`; Routes tab, indoor maps, whole course only) has three views, `heatV`. `all`: each leg's runners are shared out between its valid routes, half as many for every 10 % (at least 3 s) slower than the fastest (`heatW`, a guess). `fast`: only the fastest route of each leg. `rep`: the routes, one per leg, that run most over the same ground. The ground of a route (`heatFoot`) is the cells within `HT_M` metres of its line, never through a wall, counted once in each place. Runners come from Runners and load; without numbers each course has one. With one course they show times passed by one runner. The three views share one colour scale (`heatT`, up to the highest of the three).
- Runners per hour (`heatU` = `hour`, the second row of buttons): every cell shows the runners in its own busiest 60 minutes. `heatPlan` gives the runners of each leg for every hour that begins 5 minutes or more apart, from the same starts, speeds and spread as the load on the controls (`ldWaves`, `ldWays`, `ldSpread`); a whole leg gets the time of its middle. Without any runners typed in it is a steady flow at the start interval of each course (2 min when not set). Nothing here is measured, and there is no limit for too many.
- Numbers of a place (`heatPlace`, a tap on the map, and `heatPlaces`, the five busiest): everybody whose route crosses a line from wall to wall (`heatGate`: across the way most run, at most `HG_MAX` = 4 m to each side, in a doorway when one is close), split by the two directions, with the busiest 5 minutes. So runners on different lines through the same corridor are added up, which the colours do not do. A corridor counts once, where it is narrowest, and places on an open floor within 5 m of a control are left out.
- Running over the same ground (`heatAgain`): metres of a leg within `HT_SAME` (0.8) m of an earlier leg, how much of it runs the opposite way, and stairs taken again. `heatPick` finds the most repeated routes by changing one leg at a time from three starts, so it is close to the most there is, not proven to be it. Shown beside the heat map and, on indoor maps, in Check (`heatCheck`). There is no limit for what is too much: it only tells the numbers.
- Leg view in Routes draws only its own leg while "Hide other controls" is on (all map types). Indoors it zooms out to hold every route of the leg (`fitLeg`), shows only stairs that a shown route takes (`inUsed`), and routes play at about four times real speed.
- `inBuild` makes a raster of 0.2 m (coarser above 3 million cells): what blocks, what lies on the floor, and how wide the place is. Width is the largest circle without walls that covers the cell; doors are found apart, as gaps between two wall ends. Without a drawn runnable area (1203), everything inside the outer walls counts, and openings up to 3 m are doors.
- `inFind` is A* with 8 headings, so that a corner costs time, led by the time left without corners. `inRoutes` gives up to three routes; the ground and stairs of those found get dearer for the next. When the search finds the same way again, the next step up is larger. A route may be `inSlack()` slower than the fastest (50 %, own setting); one that is more than 20 % slower must differ on 30 % of its length, not 20 %. Sprint keeps its own limits. `inAnalyse` works out the time of any line, also those drawn by hand.
- Search and analysis must agree on what is closed, or good routes are thrown away. `inBar` lets a line touch the rim of a closed cell (`IN_RIM`), and the search does not squeeze between two closed cells that meet at a corner. Tests: `t22.js` and `t65.js`.
- A piece of a route between two linked stairs is a jump (`inJump`): drawn dashed, not counted in the length, and it costs seconds per floor.
- Stairs that a tape or a wall divides lengthwise (`inHalves`): each part gets a link to the part at the same place at the other end. The first stays the link that the Stairs tool knows, the others (`half`) follow it. `ox`, `oy` keep the place of an end as the tool saves it, `part` holds the cells of its part. One-way arrows drawn on one part count for that part only.
- Closed-off places (`icSoon`, `icFind`, `icPane`; Map tab, indoor maps only): half a second after the last change the raster is made again and searched for places with no way in (`in`), no way out again (`out`: a one-way passage into a dead end), or only a one-way passage out (`exit`). The parts of the map that lead to each other both ways are found, and the largest is taken as the building. Stairs links count, also those made by hand. Not named: less than 1.5 m² with room for a runner, the ground outside, a start that nobody comes back to and a finish that nobody leaves. They are hatched red, with a button at the top and a list under Check, where a place can be marked OK (`wcdviewer.shutok.`, known again by kind, place and size).
- A one-way passage is no wider than it is at half of the places along its arrows, so that it does not reach through the doors beside it. A passage wider than 5 m can still be passed the wrong way along its sides.
- Dynamic map flips: two buildings, one on each side of the printed map, with passages between them. Runners turn the map over when they come to a passage, also in the middle of a leg and as often as they need.
  - Drawing: map flip points, 1720 (the IOF's star, 5 mm). The same number of points stands at both ends of a passage. 1720.2 to 1720.6 are our own symbols with 2 to 6 smaller stars as on a dice. Single points within 6 mm of each other count as one group, a dice and another point within 2 mm (`inDots`), so maps from other programs work too.
  - Linking (`inLinks`): two groups with the same number are linked (`l.flip`). With three or more nothing is guessed, and they are marked "?". A line drawn with 1299 between two places without stairs is a passage too, and so is a link by hand between two such places (`w` in `stL`; "It is stairs" changes it). Older saved links without `w` stay stairs.
  - A passage usually ends open on the map. `inBuild` closes it across its narrowest place at the points, for the ground outside only, so that nobody runs round the outside of the building. Without points or a link, an open end wider than 3 m lets the outside in.
  - Cost: `inFlip` in Settings, 2 s, a guess. `inAnalyse` keeps flips apart from stairs (`flips`, `tFlip`). The passage itself has no length between its two ends.
  - Map tab: `icFlips` draws the links and the "?" half a second after the last change, and Check lists points without a partner. A linked passage counts as a way in and out for the closed-off places.
  - Printing ("Other side of the map" under On the back): `coSides` gives every floor a side. A passage always changes side, stairs never do, and the start is on side 1. When that does not add up, the print window says so. Each side is put in the middle of its page (`sdFrame`), and what belongs to the other side is covered with white (`sdWhite`) when a straight line can part them. A place by hand from Layouts is not used for the sides. The number of flips counts passages only: stairs to a floor printed on the other side are not counted.
  - Test: `t80.js pc|phone` (needs pdftotext and pdftoppm).
- Every number is an estimate: `IN_W`, `IN_T`, `IN_CROSS`, and `inC`, `inUp`, `inDown` in Settings (0.9 s for a 90° corner, 7 s up, 5 s down for M21, middle of the field). The corner was measured outdoors on sprint maps, with a large uncertainty. The warnings (`RK.isinom`) stay until times are checked indoors.
- Not done: lifts are never used, compulsory crossings (1772 to 1774) are ignored, passages in two levels (512.3) count as normal floor, letters are read but cannot be drawn, and the course check and counterflow are off.

## Tests

The tests need a map of your own, which must stay outside the repository:

```
npm run build
cd tests/map-tab && mkdir -p shots
CHROME=/path/to/chrome node t2.js /path/to/map.wcd name
```

- `t2.js` draw, edit, undo and save. `t8.js` shortcuts and undo in all three tabs. `t11.js` corners and curves, right angles, and no course symbols in the Map tab. `t5.js` touch. `t9.js` print layouts and their PDF (needs `pdfinfo`). `t10.js` older layouts, copying them, the frame by touch. `t40.js` the texts and logos already on the map (needs `pdftotext` and a map with texts beside it). `t7.js` shapes, turning, measuring and colours. `t6.js` route times after a map change, versions, scans.
- `t12.js map set tag` draws every symbol of an IOF set, saves, opens again and takes a picture before and after. `t13.js map pc|phone tag` chooses sets, searches and draws.
- `t14.js map.ocd courses.ocd pc|phone tag` opens a map and an OCAD course setting project of the same area together, again, and one after the other.
- `t79.js pc|phone` courses from Purple Pen: forks, loops, flips, cuts, crossing points, warnings, together with the map, alone, onto the open map and in a .zip. It needs no map of your own.
- `t85.js pc|phone` Save for O-Track: what is in the `.kmz`, and that map, circles and controls lie in the same place. It needs no map of your own.
- `t18.js pc|phone [set]` makes new maps, draws every symbol, saves and opens `.omap` and `.ocd`, and lays a picture on an empty map. It needs no map of your own.
- `t35.js map [1|2]` the folder chosen in the browser, with two computers that share it (the browser's private storage stands in for OneDrive).
- `t36.js pc|phone [map]` gives a map another name and compares all that is kept on the device before and after, also when the storage is full. It needs no map of your own.
- `t26.js pc|phone folder` backgrounds: every file type, placing, tracing, walls. `python3 make_bg.py folder` makes its made-up files first (needs Pillow, numpy, reportlab, ezdxf, pyshp and pyproj). It needs no map of your own.
- `t26d.js pc|phone folder` where a DXF lies: systems, units, far away, no coordinates in the map. `t26p.js pc|phone folder` aerial photos of 108 million dots. Same folder as t26.
- `t95.js pc|phone folder` an indoor map from floor plans. `python3 make_plans.py folder` makes the invented school first (needs Pillow, reportlab and ezdxf). It needs no map of your own.
- `t96.js pc|phone` a finished indoor map with a course, printed as a PDF and read again. It needs no map of your own.
- `t97.js pc|phone map.wcd [routes.json]` forbidden areas drawn and deleted, and the `.wcd` saved and opened again each time.
- `t3.js` takes a `_RouteLab.zip` from AutOmap. `t4.js` makes a field sheet and reads it back from a simulated scan and photo, and needs `pdftoppm` and Python with Pillow and numpy.
- `t15.js map.wcd pc|phone 1..6` routes after a map change. `t16.js map.wcd isom|issprom|ismtbom|isskiom|map|routes` impassable symbols and barriers.
- `t22.js pc|phone` indoor routes on a made-up building with three floors: linking stairs, doors, corners, one-way passages, warnings, PDF (needs `pdftoppm`), saving. It needs no map of your own.
- `t90.js pc|phone` runners per hour on the heat map: a doorway passed three times, stairs, directions, start intervals, a mass start, a late start, and a tap on a place, on a made-up building.
- `t73.js pc|phone` the three heat maps, running over the same ground, leg view with only its own leg, routes and stairs, zoom, and the leg opened from the list, on a made-up building.
- `t76.js pc|phone` closed-off places: rooms without a door, one-way passages, stairs, the list, OK and Undo, on a made-up building.
- `t82.js pc|phone` the indoor symbols: sizes, points that close the way or show a direction, old maps getting the new symbols.
- `t24.js pc|phone` sprint routes on a made-up town. It needs no map of your own.
- `t21.js pc|phone` the warning on sprint, mountain bike and ski maps. It needs no map of your own.
- `t23.js pc|phone` route choices on a made-up mountain bike map. It needs no map of your own.
- `t27.js map pc|phone` the O-Studio logo on prints (needs `pdftotext`).
- `t78.js` files made under the old name RouteLab still open and are saved under the new one (makes its own map).
- `t77.js [page]` the opening on the start page and its top on all screen sizes (needs no map).
- `t28.js [page]` the start screen on short phone screens: everything can be reached with a finger (needs no map).
- View keys (`mtView`, `mtVwDraw`): F2 hatches areas, F3 shows thin lines and outlines, F4 multiplies the colours that are printed over the others (`mtInk`, a rule of thumb from the CMYK values), F10 hides the backgrounds. They are classes on the drawing with one style rule per colour, only in the Map tab and on the screen. In Courses and Routes F4 is the course overprint.
- Menu items get their icon from their button, or from `MIC`. A new item needs one (`t31.js` checks).
- Symbols: right click (or press and hold) in the symbol list opens `mtSymMenu`. Hidden (`mtSHid`) and protected (`mtPro`) symbols are about the screen only and are kept per map in localStorage. `mtHits(..., true)` also finds protected ones; a hidden symbol is shown again when one draws with it.
- Editing a symbol: `FW.se` holds only what differs from the file (name, colours, numbers in the file's units, size factor) and a mark of the original (`was`), so that an edit is not applied to a file that already has it. `mtSeInfo` lists what can be edited, `sePut` puts it in the open map, `mtSeSync` draws the affected objects again. Saving: `mtSeOmap` replaces the symbol in the text, `mtSeOcd` patches the record in place (OCAD 12 and newer). A part that is shared with other symbols becomes a private copy. Symbols from the IOF sets can be edited once they are in the file.
- Drawing the shape of a symbol: `seDraw` is the sheet with the grid. It works on a list of shapes in 0.01 mm with y up, the same for both formats (`seShapes` reads them, `seWrO` and `seWrX` write them; see the comment above `SE_HE`). An edit keeps them in `sh`, by place: the symbol itself, the marks along, at the start and at the end of a line, the marks in an area. Choices (dashed, ends, edges, fill, lines) are in `x`, angles in `a`. `seStO` and `seStX` put drawings and choices in first, then `seMake` adds numbers, colours and size; what was added is marked, so that a changed colour of the original leaves it alone. In an .ocd a symbol whose length changes goes to the end of the file (`seRec`), and its line in the symbol index points there. The small icon is drawn again.
- OCAD marks which small drawings of a line are in use: 1 end, 2 start, 4 corner, 8 second. Dots and rings away from the middle are drawn as curves in `mdOcad`, because ocad2geojson puts them in the middle.
- `t71.js <map> [phone]` draws a symbol, tries the choices, saves and opens again. It works with .wcd, .ocd and .omap.
- `t32.js <map> [phone]` hide, protect, edit, save and open again. It works with .wcd, .ocd and .omap.
- `t31.js <map>` the view keys and the menu icons.
- `t29.js pc|phone` Ctrl and 45 degrees, edit line, resize, rotate, fill, fill object, change symbol, direction, connect, the round menu. It needs no map of your own.
- `t30.js` the three mouse buttons in all tabs, and the tool that moves the map. It needs no map of your own.
- `t38.js map [phone]` moving controls in Courses with each mouse button and with a finger, the selection box, only the course's own controls, and hiding the others. It needs a map with several courses.
- `t41.js pc|phone [map.wcd]` deleting unused controls and renumbering, with undo. It makes its own map; with a `.wcd` it also saves that and opens it again.
- `t44.js pc|phone [map.wcd]` runners per class, pasting from a spreadsheet, the load on the controls, and that the numbers are kept. It makes its own map.
- `t45.js map [phone]` counterflow with a slower route choice from the start to control 1: the limit, the less likely ones, OK marks and Check. It needs a map with courses and makes its own routes.
- `t46.js pc|phone` Measure in Map, Courses and Routes: the same length, area and buttons, undo, Done, and nothing moved.
- `t83.js pc|phone` editing a route by hand: size of the points, dragging without a jump, red pieces, Go around at a lake, a gap in a cliff and a house, undo. It makes its own maps.
- `t98.js pc|phone` sprint routes by hand: pulled tight when finished and after Edit, Undo, the button, the setting, thickness of the line, height on stairs, and the fastest of many ways in a made-up town. It makes its own maps.
- `t84.js <map file>` the arrow keys in Map: step sizes, Undo, held down, and where they must do nothing.
- `t47.js pc|phone` lines with crosses (711): found routes cross them but do not follow them; drawn, moved, undone, on every course, from an old file, in the map itself, sprint and mountain bike. Makes its own maps.
- `t66.js pc|phone` a long way round a lake is found; a control that is shut in gets no route. Makes its own map.
- `t49.js pc|phone [map.wcd]` bends: made, moved, removed, length, gaps, a control put in, moved controls, undo, `.omap`, and in a `.wcd` that is saved and opened again.
- `t50.js map` short counterflow is left out, and suggestions are really used: the place must be gone and the count must be the promised one. It needs a map with courses.
- `t62.js pc|phone` where a control settles: ends, bends, crossings and one point of a spur, never just anywhere along a line. It needs no map of your own.
- `t60.js map pc|phone` the back of the map: names, descriptions, map flips, relays, which way up, and the print window (needs `pdftotext` and `pdfinfo`).
- `t65.js` an empty part in a map symbol, and `.wcd` controls with five canvases. It needs no browser and no map.
- `t70.js map pc|phone` the Layouts window: pages of choices, several courses at once, pages that fit, undo, typing, arrow keys, descriptions in columns, and automatic or by hand.
- `t42.js pc|phone` a control put in between two others: dragged line, tapped line, + in the list. It makes its own map.
- `t43.js pc|phone` several courses at once, their colours, the dimmed map, and that menu, buttons and panel are the same in Courses and Routes. It makes its own map.
- `mapper.sh` takes a screenshot of a file opened in OpenOrienteering Mapper.
- In the browser, `window.__wcdTest`, `window.__dem` and `window.__mt` give tests access to the app.

## Print layouts

- `layouts = {list, use}`: a layout is a page: paper, scale, frame of the map, texts and pictures, size and place of the descriptions. `use` points from a course, or from one class of a course (`course|class`), to a layout; without an entry the first layout counts. The fields are listed above `let layouts`. Stored with the course edits (`edDoc`), and once more per map name, so that a new version of the file keeps them. Not written to `.wcd`, `.omap` or `.ocd`.
- A part of a course with a map flip can have its own layout: the course name in `use` and `own` is then followed by a line break and the number of the part. Without an entry the part uses the layout of the course. `lyOf(name, class, part)` looks them up. The parts of a course stay together in the PDF, in order.
- `lyClean` checks everything that is loaded, and turns the first form of layouts (one title, one text: `show`, `title`, `text`, `pos`) into `items`.
- The frame (`fr`, room to each edge of the paper in mm, `lyFr`) decides which part of the map is printed. The map itself is never changed. Without own values, `lyTop` leaves as much room above the map as the texts there need.
- `items` are title, course and class, scale, scale bar, texts, pictures and north arrow, each with its own typeface, size, colour and place. Texts may hold fields such as `{course}` (`LY_FLD`). What an item does not set comes from the layout.
- Pictures are kept once per device in IndexedDB (`wcdviewer.pics`) under the hash of their content; a layout holds the hash. `lyPicsOut` and `lyPicsTake` send them along with versions and routes files. `lyPicPdf` keeps a simple `.svg` as vector graphics and prints others as pictures.
- `lyJobs(co)` gives the pages of a course, one for each layout its classes use. `lyFrame` finds the print area: the place chosen by dragging (`own[course].a`, else `a`), or the middle of the course, moved aside when the descriptions would cover a control. `lyPage` puts course, items and descriptions on the page.
- The O-Studio logo (`mark`) is an item like the others: `markDraw` draws the logo of the start page and O-Studio.app on one line: the address is the name too, so it stands there only once. Without a place of its own, `markAt` puts it in a corner of the map, the lower ones first, away from the course, the descriptions and the texts. New layouts have it, and `lyClean` gives it once to layouts from before it existed (`mk`), so one that was taken off stays off. Without layouts the switch in the print window decides (`prLogo`, kept on the device). Description sheets and field sheets do not have it.
- Places are measured from the nearest edges of the page (`lyPin`, `lyAt`), so they still fit on another paper size.
- `openLayouts` is the window. Its preview runs the same `lyPage` as the PDF; `pdfShow` draws the pen's PDF commands on a canvas. A new command in `pdfPen` must be added there too. The choices are on four pages (`data-t`: courses, page, texts, on the map; `p.tab()` in the tests). Undo and redo in the window step through `past` and `next`; outside it, all changes in one visit are one step. Typing, colours and arrow keys go through `typed()`, which shows them at once and counts as one step. `put()` gives rows a layout, also several ticked ones. `fits()` finds pages on which the whole course would be, and `fitDo()` gives them to this course alone when others use the layout too. The picture of the map (`lyMap`) is kept while nothing on it has changed, until two minutes after the window is closed.
- `placeBy()` switches a course between automatic and by hand, for the map (`a`) and the descriptions (`d`). The place by hand that is not in use is kept as `ra` and `rd`.
- Descriptions can stand in columns side by side under one heading (`n` in `dsSize` and `dsDraw`): `own[course].n`, else `dc` of the layout, else automatic. `dsPlace` tries one to three columns and some places for the map, and takes what hides the fewest controls, lines, own texts and texts on the map (`lyMapTexts`, known once `mpAll` has run). `lyFrame` uses it for layouts and `prBuild` for "Same for all".
- Texts and logos already in the map file: `mpAll` finds them. Every drawn object is put on a grid of 0.5 mm, and what touches is one piece. The largest piece is the map; what it encloses belongs to it. Of the rest, pieces with a text or with a drawing that is no map symbol (numbers 101 to 799) are listed as atoms, and atoms close to each other also as one block. Texts on the map itself count only when they are very large or name a scale, a contour interval, an address or a copyright. White areas, north lines and a frame round the sheet are passed over. Texts are measured with the canvas at one size, so the result is the same on every screen. The result is kept until the map is edited (`anGeo`).
- An atom or block is known by its box (`src`, y up), so it is found again in a new version of the file (`mpHit`, 1 mm). A layout uses it as an item of the kind `map`, as a text with `src`, or leaves it out (`l.off`). Then `mpHid` keeps it from being printed at its own place. Nothing in the map file changes. In the PDF such atoms are forms of their own (`Pm` and the number), the preview has a picture of each (`mpPic`), and `prRaster` can leave objects out.
- The typefaces are the PDF's standard ones (`PDF_FONT`), which are not embedded.
- In the print window "Same for all, chosen here" prints as before layouts existed.

## The back of the map

- `o.back` in the print window: nothing, the name (`n`), name and descriptions (`nd`), descriptions (`d`), or the next part of a map flip (`p`). It is off at first and kept until the page is closed.
- `bkPlan(jobs,o)` says which side of a sheet each job is. With a back, every sheet is two pages of the PDF, front and back, so nothing shifts in two-sided printing. With `p`, a part goes on the back when it follows a map flip and has the same paper size. A map exchange starts a new sheet, and a sheet without a next part gets the name.
- `bkCard` draws the name page, in grey so that it shows less through the paper. For a relay it has team and leg (`j.team`, `j.leg`, `j.tname`, `j.rcls`, or the name `12.3` split at the dot) and never the name of the variation, which would tell runners about the forks.
- The back is upright when the sheet is turned over sideways. Printers that turn over the long side do that for upright pages; for lying pages the back is therefore turned by half a turn (`bkTurn`), and the other way round for the short side. The PDF also asks the program to print two-sided at 100 % (`ViewerPreferences`), which not every program follows.
- Test: `tests/map-tab/t60.js map pc|phone`.

## Vector graphics in the PDF

- `prVector` writes the map's drawing on the screen (SVG) as PDF commands, once for the whole file, as up to four parts that every page shows its own part of: `L` the map, `S` forbidden areas and other symbols, `C` comments, `U` the map's upper colours (only for the IOF way).
- `svgPdf` walks through the drawing. Fill patterns are not PDF patterns but single strips and dots cut to the area (`hatch`), so that no printer or viewer blurs them or shows seams. Strips are filled, not drawn as lines, because many programs widen thin lines on the screen. Letters that the PDF's own fonts lack become small pictures.
- A drawing element that `svgPdf` does not know makes it throw; the map is then printed as a picture (`prRaster`) and the print window says so. `prRaster` also makes the preview of the layouts. Field sheets are still pictures.

## Turning symbols and overprint

- A selected course symbol that can turn has a knob (`objKnob`); so has a point symbol in the Map tab. With a mouse, pressing and dragging while placing a symbol also turns it. Shift turns in steps of 15 degrees.
- Courses and course symbols are drawn in `#ovc`, mixed with the map by `mix-blend-mode: multiply` (overprint), and the PDF does the same. `setOverprint` switches both. It is off while zoomed far out, where numbers need their white edge.
- The print window has three choices for the purple (`o.purple`): overprint, under the black as the IOF recommends, or on top. For the IOF way, `prUpper` finds the place in the map's colours, and the PDF gets three layers: the map without its upper colours, the course, and the upper colours. Control numbers stay on top.

## Course symbols and ISOM 2017

- `crSize(scale)` holds the sizes of the course symbols in mm on paper; the screen, the PDF, `.omap` and the line ends in `.ocd` all use it. ISOM 2017-2 at 1:15 000: circle 5.0, start sides 6.0, finish 4.0 and 6.0, lines 0.35, numbers 4.0 high. Forest maps grow with the scale. Up to 1:5 000 the ISSprOM sizes hold: 6.0, 7.0, 5.0 and 7.0.
- `drawMarks` and `omapMarks`: forbidden area (709) with lines at 45 degrees in both directions, 0.2 wide, 1.2 centre to centre, edge 0.25; boundary (708) 0.7; crossing point (710) 0.6 inside; forbidden route (711) crosses of 3.0; first aid (712) 4.0 with arms of 1.33; refreshments (713) 3.5 high, 2.1 at the bottom.
- Sources read again in December 2026: ISOM 2017-2 with the changes of January 2022 (those of January 2024 only touch 715 among the course symbols) and ISSprOM 2019-2 revision 6. The ISSprOM sizes are for 1:4 000 and grow to 133 % at 1:3 000. The edge of a forbidden area has a meaning: solid is marked all the way in the terrain, dashed is marked here and there, none is not marked. A new area has no edge until one is chosen, and the last choice is remembered (`wcdviewer.areaedge`).
- Zoomed far out, the hatch keeps its proportions (line one sixth of the spacing) and never gets closer than 4.5 pixels.
- Forbidden areas and boundary lines are drawn by the Map tab's own drawing (`mtTab`): `oDraw()` says when, `oMade()` takes the finished shape, `oSync()` lends the tool to Courses and gives the Map tab its own back, `oKey()` has the keys. A curved one has nodes with handles in `n`; `pts` is always the plain list of corners, which everything else reads. `.omap` keeps `n`, `.wcd` and `.ocd` get the corners. Test: `tests/map-tab/t48.js pc|phone`.
- The widths in a `.wcd` are kept for saving but not drawn. Printing "under the black" puts 709, 711 and the numbers over the black (ISOM's upper purple), the rest under it.
- Saving an `.omap` again gives the symbols of an earlier save the present drawing (`redo`). `.ocd` uses the map's own symbols, and the lines end at their size.

## Ski routes (beta)

- On a ski map (`runKind()` = `isskiom`, asked for with `skOn()`) the same search and analysis run with other tables: block "SKI ROUTES", names `sk*`. The green tracks 801 to 805 and 813 are line categories 4 to 9; everything else is snow (`sko`), except prepared areas (808) and what may not be entered.
- `mulOf(c)` gives the speed share of a class for any kind of map, `clsAll(c)` its name and colour. The ski values are not in `settings.mult`, so they are never saved on a device and can be changed freely.
- `skRun()` has only M21 and W21. Women's classes get W21, all others M21.
- `pnCross()` joins tracks that cross in the middle of a line, except within 15 m of a bridge or tunnel (512).
- The speeds are measured on three championship races from January 2024 (sprint, pursuit, middle; men and women), all in one place: 312 GPS tracks and 5,365 stretches from control to control. Each track was matched to the green tracks on the race map, heights came from a 10 m height model, and the speeds are those that fit the times of whole stretches best.
- On stretches left out of each skier's own pace the typical error is 9 %, against 20 % with the guesses used before. Shares of a very wide track: wide .88, track .6, snow off the tracks .4 (best fit .45 to .5, set lower because skiers leave the tracks where the snow is good). One metre up costs as much as 16 m flat, one metre down gives 3 m back.
- Uncertain: climb fits almost as well anywhere from 14 to 20, a wide track from .8 to .95. Slow track, road, snowmobile route and prepared area were hardly used there and are guesses. Sprint is about 10 % faster than `SK_RUN`. Other snow gives other times.
- Keep the note (`SK_NOTE`) until the routes are checked on more places and on a real ski map.
- Not taken into account: compulsory tracks (the .2 symbols) and one-way arrows (841).
- Test: `tests/map-tab/t25.js`.
