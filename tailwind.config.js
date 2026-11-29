/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        app: {
          bg: '#F9FAFB',
          card: '#FFFFFF',
          border: '#E5E7EB',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(17, 24, 39, 0.03), 0 1px 3px 0 rgba(17, 24, 39, 0.04)',
        soft: '0 4px 12px -2px rgba(17, 24, 39, 0.05), 0 1px 3px 0 rgba(17, 24, 39, 0.03)',
      },
    },
  },
  plugins: [],
};
