module.exports = {
  content: ["./index.html", "./js/app.js"],
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            serif: ['"Source Serif 4"', 'Georgia', 'serif'],
          },
          colors: {
            un: {
              50: '#f1f8fe',
              100: '#e1f0fc',
              200: '#bde0fa',
              500: '#3898ec',
              600: '#2680d4',
              700: '#1a64ab',
              800: '#12487d',
              900: '#0a2f55',
            },
            mp: {
              orange: '#f38a0d',
            }
          }
        }
      }
    };
