import { preview } from 'vite'

export default async function startServer() {
  const server = await preview({
    preview: { host: '127.0.0.1', port: 4174, strictPort: true },
  })
  return () => server.close()
}
