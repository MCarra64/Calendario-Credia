globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  theme: {
    extend: {
      colors: {
        azul: '#2B88D9',
        celeste: '#80D2F2',
        verde: '#A2BF39',
        'verde-oliva': '#A2A63C',
        'gris-claro': '#F2F2F2',
        'azul-soft': '#EAF1FF',
        'celeste-soft': '#DEF4FF',
        'verde-soft': '#FAFFE4',
        ink: '#151C25',
        'light-primary': '#0061A4',
        'light-on-primary': '#FFFFFF',
        'light-surface': '#FFFFFF',
        'light-on-surface': '#1A1C1C',
        'light-on-surface-variant': '#454747',
        'light-outline': '#767777',
        'light-outline-variant': '#C6C6C7'
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '16px',
        md: '20px',
        lg: '24px',
        xl: '32px',
        full: '9999px'
      },
      fontFamily: {
        display: ['Poppins', 'sans-serif'],
        headline: ['Poppins', 'sans-serif'],
        title: ['Poppins', 'sans-serif'],
        body: ['Poppins', 'sans-serif'],
        label: ['Poppins', 'sans-serif'],
        mono: ['Poppins', 'monospace']
      }
    }
  }
};
