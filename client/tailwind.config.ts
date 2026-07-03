import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07111f',
          900: '#0c1729',
          800: '#14213d',
          700: '#22345c',
        },
        accent: {
          400: '#58d5ff',
          500: '#25b8f5',
          600: '#1d87d8',
        },
        sun: {
          400: '#ffd166',
          500: '#ffb703',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(88, 213, 255, 0.2), 0 18px 60px rgba(10, 25, 47, 0.32)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(0.95)', opacity: '0.85' },
          '70%': { transform: 'scale(1.18)', opacity: '0.12' },
          '100%': { transform: 'scale(1.22)', opacity: '0' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        pulseRing: 'pulseRing 1.8s ease-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;