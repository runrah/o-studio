import { Buffer } from 'buffer'
import polygonClipping from 'polygon-clipping'
window.Buffer = Buffer
const { readOcad, ocadToSvg, ocadToGeoJson } = require('ocad2geojson')
window.WCD = { readOcad, ocadToSvg, ocadToGeoJson, Buffer, union: polygonClipping.union }
