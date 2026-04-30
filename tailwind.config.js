/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#006D5B',
          hover: '#3A8F7B',
          active: '#52C1A3',
        },
        sage: '#C9D6A5',
        cream: '#f5f0eb',
        cta: '#F19A5C',
        destructive: '#D66567',
        sidebar: '#1c1917',
        text: '#1c1917'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      keyframes: {
        'scale-pulse': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.1)' },
        },
        'fade-slide-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'ring-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(82,193,163,0.4)' },
          '50%': { boxShadow: '0 0 0 6px rgba(82,193,163,0)' },
        }
      },
      animation: {
        'scale-pulse': 'scale-pulse 0.3s ease-in-out',
        'fade-slide-up': 'fade-slide-up 0.3s ease-out forwards',
        'ring-pulse': 'ring-pulse 2s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
