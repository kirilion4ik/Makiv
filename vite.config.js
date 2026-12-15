import vue from '@vitejs/plugin-vue'

export default {
  plugins: [vue()],
  server: { port: 5182, proxy: { '/api': 'http://127.0.0.1:8789' } }
}
