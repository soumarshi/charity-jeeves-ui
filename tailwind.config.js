module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Charitable Impact brand palette
        ci: {
          green: {
            DEFAULT: '#056B68',   // primary dark teal-green
            dark: '#033E3C',      // darker shade for headers/nav
            light: '#4CB5AB',     // lighter teal accent
            50: '#E6F5F4',
            100: '#C0E8E5',
            200: '#8CD5CF',
            300: '#4CB5AB',
            400: '#1D9A8F',
            500: '#056B68',
            600: '#045754',
            700: '#033E3C',
            800: '#022A28',
            900: '#011716',
          },
          yellow: {
            DEFAULT: '#F2C94C',
            light: '#FFF7DC',
            dark: '#D4A41E',
          },
          orange: '#F2994A',
          purple: '#6B4FA0',
          gray: {
            50: '#F9FAFB',
            100: '#F3F4F6',
            200: '#E5E7EB',
            300: '#D1D5DB',
            400: '#9CA3AF',
            500: '#6B7280',
            600: '#4B5563',
            700: '#374151',
            800: '#1F2937',
            900: '#111827',
          },
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        'ci': '0 2px 12px 0 rgba(5, 107, 104, 0.08)',
        'ci-lg': '0 8px 30px 0 rgba(5, 107, 104, 0.12)',
      },
    },
  },
  plugins: [],
};