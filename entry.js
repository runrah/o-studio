import { Buffer } from 'buffer'
import polygonClipping from 'polygon-clipping'
window.Buffer = Buffer
const { readOcad, ocadToSvg, ocadToGeoJson } = require('ocad2geojson')
const cmyk = require('ocad2geojson/src/cmyk-to-rgb')
window.WCD = { cmyk, readOcad, ocadToSvg, ocadToGeoJson, Buffer, union: polygonClipping.union }
