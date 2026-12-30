import type { NextConfig } from 'next'
const config: NextConfig = {
  poweredByHeader: false, devIndicators: false,
  async rewrites() { return { beforeFiles: [{ source: '/', destination: '/index.html' }], afterFiles: [], fallback: [] } },
  async headers() { return [{ source: '/admin/:path*', headers: [{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Cache-Control',value:'private, no-store'},{key:'X-Frame-Options',value:'DENY'}] },{source:'/api/:path*',headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Content-Type-Options',value:'nosniff'}]}] }
}
export default config
