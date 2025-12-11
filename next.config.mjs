/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ['maude-prosecrecy-lumpishly.ngrok-free.dev', 'localhost:3000'],
    },
  },
};

export default nextConfig;
