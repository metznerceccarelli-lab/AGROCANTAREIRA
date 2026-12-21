/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fundo: '#0f1729',
        topo: '#0b1220',
        cartao: '#1c2638',
        cartao2: '#243047',
        linha: '#2c3850',
        texto: '#f1f5f9',
        apagado: '#9aa6ba',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
