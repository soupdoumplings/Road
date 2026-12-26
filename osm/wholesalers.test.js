'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { getWholesalers, parseResults, csv } = require('./wholesalers')

const tags = { shop: 'wholesale', name: 'Test shop', opening_hours: 'Mo-Fr 08:00-17:00' }
const center = { lat: 27.71, lon: 85.31 }
const node = { type: 'node', id: 1, ...center, tags }

test('requests wholesale objects once and keeps typed IDs distinct', async () => {
  const rows = await getWholesalers(async url => {
    const query = new URL(url).searchParams.get('data')
    assert.ok(query.includes('nwr["shop"="wholesale"](27.58,85.20,27.82,85.53)'))
    return { ok: true, json: async () => ({ elements: [
      node, node, { type: 'way', id: 1, center, tags },
      { type: 'relation', id: 2, center, tags: { shop: 'wholesale', 'name:ne': 'पसल' } }
    ] }) }
  })
  assert.deepEqual(rows.map(r => r.id), ['node-1', 'way-1', 'relation-2'])
  assert.equal(rows[1].pin_type, 'bounding box center')
  assert.equal(rows[2].name, 'पसल')
  assert.equal(rows[2].source_url, 'https://www.openstreetmap.org/relation/2')
  assert.equal(rows[0].osm_hours, tags.opening_hours)
  assert.deepEqual([rows[0].demand, rows[0].opens, rows[0].closes], ['', '', ''])
})

test('skips invalid, unnamed, out-of-bounds and non-wholesale features', () => {
  const changes = [{ id: -1 }, { lat: 28 }, { lon: null }, { type: 'way' },
    { tags: { ...tags, name: ' ' } }, { tags: { ...tags, shop: 'supermarket' } }]
  assert.deepEqual(parseResults({ elements: changes.map(change => ({ ...node, ...change })) }), [])
})

test('rejects HTTP errors and partial or malformed data', async () => {
  await assert.rejects(getWholesalers(async () => ({ ok: false, status: 429 })), /429/)
  assert.throws(() => parseResults({ elements: [], remark: 'timeout' }), /timeout/)
  assert.throws(() => parseResults({}), /Invalid/)
  assert.throws(() => parseResults({ elements: Array(501).fill(node) }), /500/)
})

test('preserves CSV columns and quotes untrusted tags safely', () => {
  const [row] = parseResults({ elements: [node] })
  const result = csv([{ ...row, name: '  =SUM(1,2)', street: 'A "B"\nRoad' }])
  assert.ok(result.startsWith('id,name,latitude,longitude,demand,opens,closes,'))
  assert.ok(result.includes("\"'=SUM(1,2)\""))
  assert.ok(result.includes('"A ""B"" Road"'))
  assert.equal(result.trim().split('\n').length, 2)
})
