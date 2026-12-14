import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// Serve the standalone forecast without the main site's layout and global styles.
export const dynamic = 'force-static'

export async function GET() {
  const html = await readFile(join(process.cwd(), 'app/weather/index.html'), 'utf8')
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
