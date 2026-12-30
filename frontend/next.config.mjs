/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['three'],
  async rewrites() {
    const backendUrl = process.env.BACKEND_API_URL || (
      process.env.NODE_ENV === 'development' ? 'http://localhost:8081' : null
    );
    if (process.env.VERCEL && !backendUrl) {
      throw new Error('BACKEND_API_URL must be configured in Vercel to deploy SafePay API routes.');
    }
    if (!backendUrl) return [];

    if (process.env.VERCEL) {
      let parsedBackendUrl;
      try {
        parsedBackendUrl = new URL(backendUrl);
      } catch {
        throw new Error('BACKEND_API_URL must be a valid absolute URL.');
      }
      const backendHostname = parsedBackendUrl.hostname.replace(/^\[|\]$/g, '').toLowerCase();
      const isLoopback = backendHostname === 'localhost'
        || backendHostname.endsWith('.localhost')
        || backendHostname === '::1'
        || /^127(?:\.\d{1,3}){3}$/.test(backendHostname);
      if (parsedBackendUrl.protocol !== 'https:' || isLoopback || parsedBackendUrl.username || parsedBackendUrl.password) {
        throw new Error('BACKEND_API_URL must be an HTTPS backend URL without embedded credentials or localhost.');
      }
    }

    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
