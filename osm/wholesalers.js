'use strict';
(function () {

const bounds = [27.58, 85.20, 27.82, 85.53]
const query = '[out:json][timeout:25];nwr["shop"="wholesale"](' +
  bounds.map(n => n.toFixed(2)).join(',') + ');out center 501;'
const endpoint = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query)
const fields = ['id', 'name', 'latitude', 'longitude', 'demand', 'opens', 'closes',
  'hint', 'products', 'locality', 'street', 'osm_hours', 'pin_type', 'source_url', 'attribution']

function parseResults(payload) {
  if (payload?.remark) throw new Error('Incomplete Overpass response: ' + payload.remark)
  if (!Array.isArray(payload?.elements)) throw new Error('Invalid Overpass response')
  if (payload.elements.length > 500) throw new Error('Over 500 results. Narrow the search bounds.')
  const unique = new Map()
  const [south, west, north, east] = bounds
  for (const item of payload.elements) {
    const { type, id, tags } = item ?? {}
    if (!['node', 'way', 'relation'].includes(type) || !Number.isSafeInteger(id) || id <= 0) continue
    if (tags?.shop !== 'wholesale') continue
    const name = [tags.name, tags['name:en'], tags['name:ne']].find(v => typeof v === 'string' && v.trim())
    const { lat, lon } = (type === 'node' ? item : item.center) ?? {}
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue
    if (lat < south || lat > north || lon < west || lon > east) continue
    const key = type + '-' + id
    unique.set(key, {
      id: key, name: name.trim(), latitude: lat, longitude: lon,
      demand: '', opens: '', closes: '', hint: 'Wholesale',
      products: tags.wholesale || '', locality: tags['addr:suburb'] || tags['addr:city'] || '',
      street: tags['addr:street'] || '', osm_hours: tags.opening_hours || '',
      pin_type: type === 'node' ? 'node' : 'bounding box center',
      source_url: 'https://www.openstreetmap.org/' + type + '/' + id,
      attribution: '© OpenStreetMap contributors (ODbL)'
    })
  }
  return [...unique.values()]
}

async function getWholesalers(request = fetch) {
  const response = await request(endpoint, {
    headers: typeof window === 'undefined' ? { 'User-Agent': 'Road-Kathmandu/1.0 (https://github.com/soupdoumplings/Road)' } : {},
    signal: AbortSignal.timeout(40000)
  })
  if (!response.ok) throw new Error('Overpass HTTP ' + response.status + '. Try again later.')
  return parseResults(await response.json())
}

function csv(rows) {
  function quote(value) {
    const text = String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim()
    const safe = /^[=+@-]/.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  return fields.join(',') + '\r\n' +
    rows.map(row => fields.map(key => quote(row[key])).join(',')).join('\r\n') + '\r\n'
}

async function run() {
  const { writeFile } = require("node:fs/promises")
  const path = process.argv[2] || 'kathmandu-wholesalers.csv'
  const rows = await getWholesalers()
  if (!rows.length) throw new Error('No named wholesalers found. No file written.')
  await writeFile(path, csv(rows), { flag: 'wx' })
  console.log('Saved %d wholesale candidates to %s. Check locations and fill demand, opens and closes before routing.', rows.length, path)
}

if (typeof module === 'undefined') {
  window.RoadOSM = { getWholesalers, csv }
  return
}
if (require.main === module) run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
module.exports = { getWholesalers, parseResults, csv }
})()
