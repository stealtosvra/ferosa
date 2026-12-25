# Ferosa 3D Engine

One file for every 3D app: `https://ferosah.com/plugins/engine-3d/app/engine.js` (an ES module, three.js included). It knows nothing about beads or the shop.

## Start

```html
<link rel="stylesheet" href="/plugins/engine-3d/app/engine.css">
<div id="box" class="ferosa-3d" style="height:500px"></div>
<script type="module">
import * as E from '/plugins/engine-3d/app/engine.js'
const stage = new E.Stage(document.getElementById('box'))
stage.show(new E.Mesh(new E.TorusKnotGeometry(7, 2), E.material('metal', { metal: 'gold' })))
// or a model:  await stage.load('/models/chair.glb')
</script>
```

Inside the shop's own page: `const E = await ferosa3D()`. Nothing is fetched before that call.
A project somewhere else: copy `engine.js` and `engine.css` into it. They need nothing from ferosah.com.

## Stage

| Call | Does |
|---|---|
| `new Stage(box, { label, look, tap })` | A stage that fills the box. `tap(event)` = a tap that was not a turn |
| `show(object, { from: [x, y, z], floor })` | Any three.js object, sized and standing on the floor |
| `load(address or file)` | A .glb or .gltf model |
| `setLook({ light, ground, pattern, ink, strength })` | Light, background and pattern |
| `spin(1 to 10)`, `spin(0)` | Turns by itself, stops |
| `frame()` | Shows the whole piece again |
| `picture()`, `small(w, h)`, `jpeg()` | PNG, small picture as an address, JPEG bytes |
| `root`, `refresh()` | Put your own things in `root`, then call `refresh()` and `frame()` |
| `room = () => [above, right, below, left]` | Pixels your buttons take, so the piece stays clear of them |
| `dispose()` | Ends the stage |

## Light and background window

```js
const look = E.lookPanel(emptyDiv, { look: E.readLook('my-app-look'), stage: box, change: l => { E.keepLook('my-app-look', l); stage.setLook(l) }, close: () => emptyDiv.hidden = true })
look.draw()   // when you open it;  look.reset() goes back to the start
```

Lists to use or add to: `LIGHTS`, `GROUNDS`, `PATTERNS`. The colour wheel alone: `wheel(div, words, onColour)`.

## Materials

`material(preset, { color, metal, ab, size, cut })`. Presets: metal, plated, pearl, pearl-glass, crystal, glass, glass-frosted, acrylic, acrylic-clear, gem, gem-matte, wood, clay, shell, rubber, cord, leather. Metals: gold, silver, rose-gold, copper, bronze, brass, platinum, gunmetal, black.

## A bigger app

Extend `Stage`, as the Bead Studio does (`src/viewport.ts`), and answer only what you need: `filled`, `bounds()`, `view()`, `step(dt)`, `clean(on)`, `soon()`.

All of three.js is there too: `E.Mesh`, `E.Vector3`, `E.GLTFLoader`, `E.OrbitControls` … Import three.js from the engine and never a second time, because two copies do not understand each other.

Three.js is free to use, also in things you sell (MIT licence). Leave the licence line at the end of engine.js where it is.
