import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Substitui o "indigo" padrão do Tailwind pelo azul da logo EvoluiGente
        indigo: {
          50: '#EAF2FB',
          100: '#CFE2F5',
          200: '#A3C5EA',
          300: '#71A4DC',
          400: '#4784CB',
          500: '#2D68B0',
          600: '#1D4E8F',
          700: '#173F73',
          800: '#12305A',
          900: '#0D2340',
        },
      },
    },
  },
  plugins: [],
}

export default config
