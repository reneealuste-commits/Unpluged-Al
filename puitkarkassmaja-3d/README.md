# Puitkarkassmaja 3D

Interactive 3D model of an Estonian timber-frame house (puitkarkassmaja) with a habitable attic floor and a material calculator. The whole interface is in Estonian. There are no prices.

The page is a static Vite build, meant to be embedded on [kaksarboristi.ee](https://kaksarboristi.ee) as its own menu page inside an iframe. It does not set `X-Frame-Options` and does not try to leave the frame. `vercel.json` sends `Content-Security-Policy: frame-ancestors *`.

One geometry generator (`src/model/generate.ts`) builds every stud, joist, rafter, batten and board. The 3D scene and the cut list both read that list, so a change to the sliders updates the model and the quantities together.

## Develop

```bash
cd puitkarkassmaja-3d
npm install
npm run dev
```

## Test and build

```bash
npm test
npm run build
npm run preview
```

`npm run build` typechecks and writes a static site to `dist/`.

## Deploy on Vercel

Create a project (or a preview deployment) with this directory as the root. Do not deploy from the repository root, and do not promote the deployment to production unless you mean to.

| Setting | Value |
| --- | --- |
| Root Directory | `puitkarkassmaja-3d` |
| Framework Preset | Vite |
| Install Command | `npm install` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

No environment variables are required. A preview deployment is:

```bash
cd puitkarkassmaja-3d
vercel deploy
```

`vercel deploy` without `--prod` stays a preview URL. `vercel.json` in this folder is picked up when the project root is `puitkarkassmaja-3d`.

Embed:

```html
<iframe
  src="https://YOUR-PREVIEW.vercel.app/"
  title="Puitkarkassmaja"
  style="width: 100%; height: 100vh; border: 0"
></iframe>
```

Give the iframe a height. The page fills its frame (`height: 100%` on the document, with `100dvh` as a fallback when it is opened on its own).

## Using the page

- One finger, or the left mouse button, rotates the model. Pinch or the scroll wheel zooms. Two fingers, or the right mouse button, pan.
- Tapping a piece makes that piece solid and opens a card: Estonian name, cross-section, length in millimetres, and how many identical pieces the model contains. Tapping empty space clears the selection.
- Layer chips: vundament ja alustala, põrand, seinad, lagi, teine korrus, katus, terrass, märgruum, aknad, plaadid ja kiled. Märgruum and plaadid ja kiled start off so the frame stays readable.
- Plahvatusvaade lifts the layers apart.
- Sliders rebuild the house: maja pikkus, laius, seina kõrgus (stud length), post and joist spacing, and a separate Katus group (kalle 25–52°, räästas, viilu üleulatus, sarikate samm).
- Põrandatüüp switches the floor buildup: laudpõrand talastikul, parkett, ujuv laminaat, kork, or tile on a screed. The same finish is used on the ground floor and on the attic subfloor. Terrace decking stays pressure-treated boards.
- The cut list groups timber by name and cross-section, with piece counts, lengths, running metres and cubic metres. Sheets and membranes are square metres. Insulation is square metres and cubic metres. Roofing is square metres. A waste percentage defaults to 10% and is applied to the totals.
- CSV uses semicolons and a decimal comma so Excel in Estonian opens it. PDF is generated in the browser (jsPDF, with a subset of DejaVu Sans so õ ä ö ü print correctly).

## What the diagram did not specify

The in-app **Eeldused** panel states these in Estonian and updates the numbers when the sliders move. Summary for the default 9000 × 7200 mm house:

- Exterior size is the outside face of the studs. Cladding and the wind board sit outside that face.
- Seina kõrgus is the stud length between the bottom plate and the top plates (default 2500 mm). Floor to the ceiling vapour barrier is about 2450 mm.
- Exterior plates and studs are Pruss 50×150. There is a bottom plate and a double top plate. The gable walls run through the corners; the long walls butt into them.
- Studs, joists and rafters are spaced at the chosen centre (600 / 600 / 900 mm) and then fitted so there is a member at both ends. The real spacing is shown in the panel.
- Openings have king studs, jack studs, a header and cripples. The header is Sillus 50×150 up to a 1200 mm span, 50×200 up to 1800 mm and 50×250 beyond that, in as many plies as the wall is thick. Windows have a sill. Doors cut the bottom plate. Window units sit on the Aknad layer; the card shows the unit size and the rough opening.
- The ground floor is divided, for this model, into a hall, a living room with the bay, a bedroom, a bathroom and a technical room, so every room has an exterior window. The bathroom window is smaller and higher. Each gable end of the attic has one window; the bedroom one is egress-sized when the roof slope allows it.
- A longitudinal interior wall, Pruss 50×100, carries the floor and the ceiling at mid-span. Joists do not span the full width. The default width is 7200 mm so the stair stays in the front half.
- Alustala 100×200 lies flat: 200 mm across the wall and 100 mm tall, outer face flush with the studs. Floor joists sit on it. A foundation strip, 300 mm wide and 500 mm deep, sits under the perimeter and under the centre wall, 40 mm proud of the frame.
- Pruss 50×50 is a single row of noggings at mid-height of each stud bay.
- The default floor is boards on 25×50 battens over joists 63×200, with 25×100 boards under the joists. Other floor types replace that finish with OSB, a membrane and the chosen covering. Straight members longer than 5400 mm are split. Sloped rafters stay in one piece.
- Insulation fills the cavities: 150 mm in exterior walls, 200 mm between floor joists, 200 mm between ceiling joists. The attic between the rafters is cold and is not insulated.
- Wall, outside to inside: cladding 21 mm, 25 mm vent gap, 25 mm wind board, studs and insulation, vapour barrier, 25×50 lining battens at 600 mm, 15 mm interior lining. The interior wall is left unlined. Ceiling lining and vapour barrier are fixed to the underside of the ceiling joists.
- Gable triangles continue the 50×150 studs up to the rafter line, with a wind membrane and cladding on the triangle.
- Roof pitch defaults to 42° and can be set from 25° to 52°. Eaves and verge overhangs are separate sliders (defaults 450 mm and 300 mm). Tile battens keep a 340 mm gauge measured from the eave, so changing the pitch does not slide the whole roof lattice. An assumed ridge board, Harjapruss 50×200, is not labelled on the source drawing.
- The attic is a second floor: joists Laetalad 50×200 with rim joists Ääretala 50×200 and blocking Sildamine 50×200, a 22 mm subfloor, the selected floor finish, knee walls, collar ties Penn 50×150, and stud partitions for a hall, bedrooms and a bathroom. The bathroom is kept off the chimney. The stair opening is trimmed with extra joists. Knee-wall height follows the pitch.
- The stair is an L with a landing. Default rise is 180 mm, going 270 mm, 2R+G 630 mm, about 34°, with headroom above 2000 mm under the default roof. Both sides have a handrail, balusters are close enough that a 100 mm sphere cannot pass, and the upstairs opening has a 950 mm guard. If the pitch or the plan cannot keep that comfort, the panel shows a warning instead of a steeper stair.
- Both bathrooms are wet rooms on the Märgruum layer: fixture noggins, moisture board, a second stiff subfloor, a sloped screed to a floor drain, a membrane with upturns and corner tape, pipe collars and a ventilation duct. The exact product system still governs a real project.
- The chimney is brick, 480×380 mm, on the ridge between two rafters. It is named Korsten. It interrupts the centre wall, the joists and the ridge board.
- The bay (erker) projects from the front wall, with three panes on the long face and one pane on each return, its own short joists and a small lean-to roof using the same rafter section.
- The terrace is at the left gable corner. Posts and beams are Pruss 100×100. Deck joists and boards are the pressure-treated sections from the drawing. The pergola rafters are open: no membrane and no tiles. Because the floor is above grade, five rises of steps are added in front of the terrace, built from the same treated boards and joists.
- Films are drawn thicker than they are so they can be tapped. Their quantity is area, not the visual thickness. Foundation and chimney volumes are listed apart from the timber.
- Välisvoodrilaud and sisevoodrilaud are areas (m²), one panel per wall or roof plane, because the drawing does not give those boards a cross-section. Structural boards (põrandalaud, laud 25×100, roovlatt, and so on) are individual pieces.

Cladding, lining, wind board, vapour barrier, roof underlay, roof wind membrane, insulation and roofing follow the **Plaadid ja kiled** toggle and lift a step further in the exploded view than the frame they belong to.

## Stack

Vite, React, Three.js via `@react-three/fiber` and `@react-three/drei`. Repeated boxes are GPU instanced and still picked individually. PDF export embeds a subset of DejaVu Sans (Bitstream Vera / DejaVu license) so Estonian characters survive jsPDF.
