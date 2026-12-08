import type { CSSProperties } from 'react'
import {
  actions,
  board,
  categories,
  categoryButton,
  focusRing,
  itemButton,
  itemInk,
  palette,
  price,
  sizeButton,
  sizes,
  swatchDot,
  swatchRing,
} from './board.ts'
import { BackGlyph, CameraGlyph, GarmentGlyph } from './glyphs.tsx'
import { at, type ClosetState, type Row } from './navigation.ts'

/**
 * Closet, drawn to its board at `state`: the board's markup and CSS, element by element, with its
 * camera view's placeholder. A pure function of the state; index.tsx holds the state.
 */
export function Closet({ state }: { state: ClosetState }) {
  const category = at(categories, state.cat)
  const [itemName] = at(category.items, state.item)
  const color = at(palette, state.color).label
  /** A control's style, with the board's focus style if the remote's focus is on it. */
  const control = (style: CSSProperties, row: Row, index: number): CSSProperties =>
    state.focus?.row === row && state.focus.index === index ? { ...style, ...focusRing } : style

  return (
    <div style={board.layer}>
      <h1 style={board.title}>Closet</h1>
      {/* The board's link to the home view. The remote's Back and Home do that here (the shell). */}
      <div role="img" aria-label="Back to Home" style={board.back}>
        <BackGlyph />
      </div>
      <div style={board.cameraOn}>
        <span style={board.cameraDot} />
        Camera on
      </div>

      {/* The camera view: on the glass the live camera image fills this area (a later item). */}
      <div style={board.topLeft} />
      <div style={board.topRight} />
      <div style={board.bottomLeft} />
      <div style={board.bottomRight} />
      <div style={board.cameraView}>
        <CameraGlyph />
        <div style={board.cameraTitle}>Live camera view</div>
        <div style={board.cameraText}>
          Your camera image fills this area, with the selected piece fitted to you.
        </div>
      </div>
      <div style={board.tryingOn}>{`Trying on: ${itemName} in ${color}`}</div>

      <section aria-label="Closet controls" style={board.controls}>
        <div style={board.heading}>
          <div style={board.itemName}>{itemName}</div>
          <div style={board.price}>{price}</div>
        </div>
        <div style={board.categoryRow}>
          {categories.map(({ label }, index) => (
            <button
              key={label}
              type="button"
              style={control(categoryButton(index === state.cat), 'categories', index)}
            >
              {label}
            </button>
          ))}
        </div>
        <div style={board.itemRow}>
          {category.items.map(([name, short], index) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              style={control(itemButton(index === state.item), 'items', index)}
            >
              <GarmentGlyph path={category.glyph} ink={itemInk(index === state.item)} />
              <span style={board.itemLabel}>{short}</span>
            </button>
          ))}
        </div>
        <div style={board.colorRow}>
          <span style={board.rowLabel}>{`Color · ${color}`}</span>
          <div style={board.swatches}>
            {palette.map(({ label, hex }, index) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                style={control(swatchRing(index === state.color), 'colors', index)}
              >
                <span style={swatchDot(hex)} />
              </button>
            ))}
          </div>
        </div>
        <div style={board.sizeRow}>
          <span style={board.rowLabel}>Size</span>
          <div style={board.sizeButtons}>
            {sizes.map((label, index) => (
              <button
                key={label}
                type="button"
                style={control(sizeButton(index === state.size), 'sizes', index)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div style={board.actionRow}>
          {actions.map(({ label, style }, index) => (
            <button key={label} type="button" style={control(style, 'actions', index)}>
              {label}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
