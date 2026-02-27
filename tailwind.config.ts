import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'allegro-orange': '#16a34a',
        'allegro-orange-dark': '#15803d',
        'allegro-gray': '#f0fdf4',
        'allegro-dark-gray': '#1c2e22',
        'krakow-orange': '#16a34a',
        'krakow-orange-dark': '#15803d',
        'krakow-gray': '#f0fdf4',
        'krakow-dark-gray': '#1c2e22',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
    },
  },
  plugins: [],
}
export default config
