import assert from 'node:assert/strict'
import fs from 'node:fs'
const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync('engine.wasm'))
assert.equal(e.schedule(1,1,60,0),60001)
assert.equal(e.schedule(0,0,1,0),-1)
assert.equal(e.schedule(0,0,0,32),-1)
assert.equal(e.next(0,0,0),-1)
assert.equal(e.next(0,60,0),3600000)
assert.equal(e.next(0,60,2),300000)
assert.equal(e.next(0,60,3),-2)
assert.ok(e.choose(-1,10,10))
assert.ok(!e.choose(5,10,10))
