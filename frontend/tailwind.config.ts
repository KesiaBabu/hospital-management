import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effcf9', 100: '#d3f8f0', 200: '#a8f0e1', 300: '#72e2cf', 400: '#3ccab8',
          500: '#1fb09f', 600: '#138d82', 700: '#13716a', 800: '#145a56', 900: '#154b48', 950: '#062d2d',
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px rgba(16,24,40,.06)',
      },
    },
  },
  plugins: [],
};

export default config;
