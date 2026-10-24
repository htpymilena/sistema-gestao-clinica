/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        clinic: {
          bg: '#E8EEF6',
          surface: '#F7F9FC',
          surfaceAlt: '#EEF3FA',
          panelHeader: '#DDE8F6',
          fieldBg: '#F1F5FB',
          fieldBorder: '#A9BDD8',
          border: '#C5D3E6',
          borderInner: '#D3DEEE',
          menu: '#1E3A66',
          primary: '#2B5FAE',
          primaryDark: '#1F4687',
          primaryLight: '#D6E4F7',
          text: '#1B2A41',
          textSecondary: '#465A78',
          status: {
            scheduledBg: '#D6E4F7',
            scheduledBorder: '#A9BDD8',
            scheduledText: '#1F4687',
            doneBg: '#D5EBE3',
            doneBorder: '#9CCBB9',
            doneText: '#1F5E4B',
            missedBg: '#F6E6C8',
            missedBorder: '#DDBE82',
            missedText: '#7A4F0B',
            canceledBg: '#EBDCDC',
            canceledBorder: '#CDA5A5',
            canceledText: '#7A2E2E',
          }
        }
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
