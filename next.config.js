/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
       protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "https",
        hostname: "localhost",
        port: "7208",
      },
      {
        protocol: "https",
        hostname: "arielplacer-001-site1.qtempurl.com",
      },
    ],
  },
};

module.exports = nextConfig;
