# PixelToPieces — Interactive In-Browser Design Editor Specification (Phase 2)

Companion to [PIXELTOPIECES.md](../../PIXELTOPIECES.md) and [architecture_parameters.yaml](../architecture_parameters.yaml).

---

## 1. Scope & Architecture

- **Target App:** `apps/web/src/features/design-editor/`
- **Canvas Engine:** Fabric.js (`fabric@^6.9.1`)
- **Integration Strategy:** Exports print-ready 300 DPI PNG files directly to the existing `POST /api/v1/uploads` endpoint, validates against `POST /api/v1/preflight/inspect/:fileId`, and attaches `artworkFileId` to the cart via `POST /api/v1/cart/items`. Design JSON state (`EditorDocument`) is persisted client-side per artwork ID and product draft for re-editing.

---

## 2. Coordinate System & Print Geometry

1. **Full-Bleed Canvas:**
   - $\text{fullWidthMm} = \text{trimWidthMm} + 2 \times \text{bleedMm}$
   - $\text{fullHeightMm} = \text{trimHeightMm} + 2 \times \text{bleedMm}$
2. **Display Sizing:**
   - Screen canvas scales proportionally to fit within a $560 \times 400\text{ px}$ viewport envelope using `getDisplayPixelsPerMm(dimensions)` so every SKU (Visiting Card, A4 Letterhead, A5 Flyer, DL Envelope) fits comfortably at `100%` zoom.
3. **300 DPI Print Export Dimensions:**
   - $\text{exportPx} = \text{round}\left(\frac{\text{fullMm}}{25.4} \times \text{dpi}\right)$
   - Visiting Card (`85×55 mm` + `3 mm` bleed) → `1075 × 720 px`
   - A4 Letterhead (`210×297 mm` + `3 mm` bleed) → `2551 × 3579 px`
   - A5 Flyer (`148×210 mm` + `3 mm` bleed) → `1819 × 2551 px`
   - DL Envelope (`220×110 mm` + `3 mm` bleed) → `2669 × 1370 px`
4. **Live Print Guides Overlay:**
   - **Bleed (Red Dashed):** Outer boundary of full-bleed canvas (`+bleedMm`).
   - **Trim (Cyan Solid + Corner Crop Marks):** Finished cut boundary inset by `bleedMm`.
   - **Safe Zone (Green Dashed):** Critical text/logo margin inset by `bleedMm + safetyMarginMm`.
   - Guides are rendered on a `pointer-events-none` DOM overlay scaled in lockstep with `zoom` and are never included in exported artwork.

---

## 3. Editor Features

- **Object Types:** Interactive `IText` (double-click inline edit), Shapes (`Rect`, `Circle`, `Triangle`, `Line`), Uploaded Images/Logos (`PNG`, `JPG`, `SVG` up to `10 MB`).
- **Manipulation:** Drag, resize, rotate, duplicate (`Ctrl/Cmd+D`), delete (`Delete`/`Backspace`), arrow-key nudge (`1 px` / `10 px` with `Shift`), align to trim bounds (left/center/right/top/middle/bottom).
- **Layer Management:** Select, toggle visibility, lock/unlock, reorder (`Bring Forward`, `Send Backward`, `Bring to Front`, `Send to Back`), and delete.
- **Styling:** Font family, font size, bold/italic/underline, text alignment, line height, letter spacing, fill color, shape stroke width/color, corner radius, opacity, and per-side canvas background color.
- **Multi-Side & History:** Front and Back sides stored in `EditorDocument.sides`, with independent per-side Undo/Redo history stacks (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` / `Ctrl/Cmd+Y`), plus orientation flip (Portrait / Landscape) and copy-front-to-back support.
- **Export Safety:** Offscreen `StaticCanvas` renders the serialized Fabric state to exact 300 DPI pixel dimensions (`image/png`) without disturbing active zoom or selection; failed uploads surface an inline error and never fail silently.
