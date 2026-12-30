const HEIGHTS = [40, 40, 40, 120, 220, 300, 180]

/** 圖示裡的聲波，和 docs/icon.svg 相同。顏色跟著文字，前面三個小點較淡。 */
export function Wave() {
  return (
    <svg className="wave" viewBox="72 104 368 304" fill="currentColor" aria-hidden="true">
      {HEIGHTS.map((height, i) => {
        const dot = i < 3
        const width = dot ? 40 : 36
        const x = 256 + (i - 3) * 54 - width / 2
        return (
          <rect key={i} x={x} y={256 - height / 2} width={width} height={height} rx={width / 2} opacity={dot ? 0.5 : 1} />
        )
      })}
    </svg>
  )
}
