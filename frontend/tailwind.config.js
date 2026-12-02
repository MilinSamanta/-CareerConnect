/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#F7F6F2',
        surface: '#FFFFFF',
        subtle: '#F1EFE9',
        border: {
          DEFAULT: '#E4E1D8',
          strong: '#CFCAC0',
        },
        ink: {
          DEFAULT: '#14171C',
          secondary: '#4A525D',
          muted: '#717985',
        },
        brand: {
          50: '#EEF3F8',
          100: '#D9E4EF',
          200: '#B8CCE0',
          300: '#8BAAC9',
          400: '#5C85AF',
          500: '#35618E',
          600: '#1B3B5A',
          700: '#142D45',
          800: '#0F2234',
          900: '#0A1724',
        },
      },
    },
  },
  plugins: [],
};
