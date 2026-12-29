module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    fontFamily: {
      primary: 'Gilda Display',
      secondary: 'Barlow',
      tertiary: 'Barlow Condensed',
    },
    container: {
      padding: {
        DEFAULT: '15px',
      },
    },
    screens: {
      sm: '640px',
      md: '768px',
      lg: '960px',
      xl: '1140px',
    },
    extend: {
      colors: {
        primary: '#0a0a0a',
        accent: {
          DEFAULT: '#a37d4c',
          hover: '#967142',
        },
      },
      backgroundImage: {
        room: "url('/src/assets/img/room.jpg')",
      },
      keyframes: {
        /* Fade up with 3D depth */
        fadeUp3d: {
          '0%':   { opacity: '0', transform: 'translateY(48px) translateZ(-40px) rotateX(8deg)' },
          '100%': { opacity: '1', transform: 'translateY(0)    translateZ(0)     rotateX(0deg)' },
        },
        /* Fade in from below with slight scale */
        revealUp: {
          '0%':   { opacity: '0', transform: 'translateY(32px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0)    scale(1)'    },
        },
        /* Slide + fade from left with depth */
        slideLeft3d: {
          '0%':   { opacity: '0', transform: 'translateX(-60px) rotateY(-12deg)' },
          '100%': { opacity: '1', transform: 'translateX(0)      rotateY(0deg)'  },
        },
        /* Slide + fade from right with depth */
        slideRight3d: {
          '0%':   { opacity: '0', transform: 'translateX(60px) rotateY(12deg)' },
          '100%': { opacity: '1', transform: 'translateX(0)    rotateY(0deg)'  },
        },
        /* 3D flip in for cards */
        flipIn: {
          '0%':   { opacity: '0', transform: 'perspective(600px) rotateX(30deg) translateY(40px)' },
          '100%': { opacity: '1', transform: 'perspective(600px) rotateX(0deg)  translateY(0)'   },
        },
        /* Subtle float */
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        /* Gold glow pulse */
        goldPulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(163,125,76,0)', opacity: '1' },
          '50%':      { boxShadow: '0 0 24px 6px rgba(163,125,76,0.25)', opacity: '0.95' },
        },
        /* Shimmer sweep */
        shimmerSweep: {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0'  },
        },
        /* Rotate slow — for decorative orbs */
        rotateSlow: {
          '0%':   { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        /* Fade in */
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        /* Scale pop */
        scalePop: {
          '0%':   { opacity: '0', transform: 'scale(0.85)' },
          '70%':  { transform: 'scale(1.03)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        /* Staggered number count feel */
        countUp: {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)'    },
        },
        /* Slide in from right — for side drawers */
        slideInRight: {
          '0%':   { opacity: '0', transform: 'translateX(100%)' },
          '100%': { opacity: '1', transform: 'translateX(0)'    },
        },
      },
      animation: {
        'fade-up-3d':    'fadeUp3d    0.75s cubic-bezier(0.22,1,0.36,1) both',
        'reveal-up':     'revealUp    0.65s cubic-bezier(0.22,1,0.36,1) both',
        'slide-left-3d': 'slideLeft3d 0.75s cubic-bezier(0.22,1,0.36,1) both',
        'slide-right-3d':'slideRight3d 0.75s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in':       'flipIn      0.7s  cubic-bezier(0.22,1,0.36,1) both',
        'float':         'float       3.5s  ease-in-out infinite',
        'gold-pulse':    'goldPulse   2.5s  ease-in-out infinite',
        'shimmer':       'shimmerSweep 1.4s linear infinite',
        'rotate-slow':   'rotateSlow  18s   linear infinite',
        'fade-in':       'fadeIn      0.5s  ease both',
        'scale-pop':     'scalePop    0.55s cubic-bezier(0.22,1,0.36,1) both',
        'count-up':      'countUp     0.6s  cubic-bezier(0.22,1,0.36,1) both',
        'slide-in-right':'slideInRight 0.28s cubic-bezier(0.22,1,0.36,1) both',
        /* Delay variants */
        'fade-up-3d-100': 'fadeUp3d 0.75s 0.1s cubic-bezier(0.22,1,0.36,1) both',
        'fade-up-3d-200': 'fadeUp3d 0.75s 0.2s cubic-bezier(0.22,1,0.36,1) both',
        'fade-up-3d-300': 'fadeUp3d 0.75s 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'fade-up-3d-400': 'fadeUp3d 0.75s 0.4s cubic-bezier(0.22,1,0.36,1) both',
        'fade-up-3d-500': 'fadeUp3d 0.75s 0.5s cubic-bezier(0.22,1,0.36,1) both',
        'fade-up-3d-600': 'fadeUp3d 0.75s 0.6s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in-100':    'flipIn   0.7s  0.1s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in-200':    'flipIn   0.7s  0.2s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in-300':    'flipIn   0.7s  0.3s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in-400':    'flipIn   0.7s  0.4s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in-500':    'flipIn   0.7s  0.5s cubic-bezier(0.22,1,0.36,1) both',
        'flip-in-600':    'flipIn   0.7s  0.6s cubic-bezier(0.22,1,0.36,1) both',
      },
    },
  },
  plugins: [],
};
