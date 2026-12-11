import { isLight, luma } from './model'

const chroma = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return Math.max(r, g, b) - Math.min(r, g, b)
}

/// Paints the app in the season's club colour, lifted off the background only where it would vanish into it.
export function applyAccent(hex: string) {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const raw = `#${hex.replace('#', '')}`
  const grey = chroma(raw) < 0.12
  const shown = grey && !dark && luma(raw) > 0.9 ? '#DEDAE4' : grey && dark && luma(raw) < 0.08 ? '#3A3744' : raw
  const root = document.documentElement.style
  root.setProperty('--accent', shown)
  root.setProperty('--on-accent', isLight(shown) ? '#0D0D12' : '#FFFFFF')
  root.setProperty('--on-accent-quiet', isLight(shown) ? 'rgba(13,13,18,0.65)' : 'rgba(255,255,255,0.72)')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', shown)
}
