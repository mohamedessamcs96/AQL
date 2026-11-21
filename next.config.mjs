import { withPayload } from '@payloadcms/next/withPayload'

// Old app-style addresses now live at website-style ones.
const moved = [
  ['/home', '/'],
  ['/market', '/requests'],
  ['/market/:path*', '/requests/:path*'],
  ['/brains', '/people'],
  ['/brains/:path*', '/people/:path*'],
  ['/roots', '/practices'],
  ['/roots/:path*', '/practices/:path*'],
  ['/grove', '/journal'],
  ['/grove/news', '/journal'],
  ['/grove/circles/:path*', '/journal/circles/:path*'],
  ['/workroom/:path*', '/account/work/:path*'],
  ['/me', '/account'],
  ['/wallet', '/account'],
  ['/settings', '/account'],
  ['/messages', '/account'],
  ['/notifications', '/account'],
]

// The AQL API (server/). The browser reaches it through /backend on
// this same address, so its login cookie belongs to the website.
const apiUrl = process.env.API_URL ?? 'http://localhost:4000'

export default withPayload({
  async rewrites() {
    return [
      { source: '/backend/:path*', destination: `${apiUrl}/:path*` },
      { source: '/uploads/:path*', destination: `${apiUrl}/uploads/:path*` },
    ]
  },
  async redirects() {
    return moved.map(([source, destination]) => ({ source, destination, permanent: true }))
  },
})
