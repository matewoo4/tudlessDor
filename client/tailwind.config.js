/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          950: '#070b14',
          900: '#0d1322',
          800: '#151e32',
          700: '#1f2b47'
        }
      },
      animation: {
        'pulse-glow': 'pulseGlow 1.8s ease-in-out infinite'
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.85' },
          '50%': { opacity: '1' }
        }
      }
    }
  },
  plugins: []
};