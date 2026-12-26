const token = name => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Alexandria Variable"', 'sans-serif'],
        body: ['"IBM Plex Sans Arabic"', 'sans-serif']
      },
      // Values live in index.css so light and dark share one set of classes.
      colors: {
        page: token('page'),
        surface: token('surface'),
        sunken: token('sunken'),
        band: token('band'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        primary: token('primary'),
        onprimary: token('onprimary'),
        notice: token('notice'),
        noticeink: token('noticeink'),
        male: token('male'),
        female: token('female'),
        danger: token('danger'),
        send: token('send')
      }
    }
  },
  plugins: []
};
