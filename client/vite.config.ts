import { defineConfig } from 'vite'
import path from 'path'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
    plugins: [
        basicSsl()
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    },
    server: {
        port: 3040,
        host: true,
        allowedHosts: ['localhost', 'climatic.simonpotel.com']
    },
    preview: {
        port: 3040,
        host: true,
        allowedHosts: ['localhost', 'climatic.simonpotel.com']
    }
})
