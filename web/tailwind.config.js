/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--canvas)',
        block: 'var(--block)',
        ink: 'var(--ink)',
        onInk: 'var(--on-ink)',
        subtle: 'var(--subtle)',
        pink: 'var(--accent)',
        onPink: 'var(--on-accent)',
        deep: '#17151A',
        onDeep: '#FFFFFF',
      },
      fontFamily: {
        display: ['Archivo', 'system-ui', 'sans-serif'],
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: { none: '0' },
    },
  },
  plugins: [],
}
