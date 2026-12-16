// The free side next to a tall block of text. The river enters at the top and leaves at the
// bottom, so it stays on this side for the whole height and never runs under the text.
export function RiverSide() {
  return (
    <span className="flex flex-1 flex-col items-center justify-between self-stretch">
      <span data-river="bend" className="size-px" />
      <span data-river="bend" className="size-px" />
    </span>
  )
}
