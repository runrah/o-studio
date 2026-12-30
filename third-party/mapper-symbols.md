# IOF map symbol sets

The symbol sets in `app.src.html` (`<script id="iofdata">`) are made by `tools/make_symbol_sets.py` from the symbol sets of
OpenOrienteering Mapper 0.9.5: ISOM 2017-2, ISSprOM 2019 and ISSkiOM 2019.

The symbol files of [AutOmap](https://github.com/runrah/automap) (`automap/data/isom2017-2_*.ocd`) are the same ISOM 2017-2 set, written by `tools/make_automap_symbols.mjs`.

Copyright 2012-2017 Thomas Schöps, 2012-2020 Kai Pastor, 2012-2013 Pete Curtis, 2012-2013 Jan Dalheimer. https://github.com/OpenOrienteering/mapper
Licence: GNU General Public License, version 3 or (at your option) any later version: https://www.gnu.org/licenses/gpl-3.0.html

## Changed on 24 December 2026

- Course symbols, text symbols, logos and symbols of older specifications are left out.
- Symbols the IOF has added or changed since then were made from the sizes in the specifications. The whole ISMTBOM 2022 set was
  put together this way, from the other sets and new symbols. The script shows each one.

The indoor set (ISInOM 2027) is not from Mapper. `tools/add_indoor_set.py` makes it from the symbol file "ISInOM, Revision 6.7 - International Specification for Indoor Orienteering Maps" of the IOF Map Commission, (c) International Orienteering Federation, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: numbers written shorter, texts and course symbols left out, one arrow turned round, the dots of the curtain closer together, and the symbols 1299 and 1720.2 to 1720.6 added.
Sizes and colours the wiki does not give as text are O-Studio's own estimates, and symbol 1299 is O-Studio's own.

The specifications are by the International Orienteering Federation. They were used for sizes and names; no text or pictures are copied.
