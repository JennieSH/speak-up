/** 等離場動畫播完。使用者設定減少動態效果時不等。 */
export const animationEnd = (ms: number) =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms))
