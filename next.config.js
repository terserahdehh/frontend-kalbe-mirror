/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Prevent pdfjs-dist from trying to bundle the node 'canvas' package in the browser
    if (!isServer) {
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        canvas: false,
      };
      // (Optional) make sure worker files don’t get mis-bundled
      config.module.rules.push({
        test: /pdf\.worker(\.min)?\.js$/,
        type: 'asset/resource',
      });
    }
    return config;
  },

  async redirects() {
    return [
      {
        source: '/',
        destination: '/kalbe',
        permanent: false,
      },
    ];
  },
};

module.exports = nextConfig;
