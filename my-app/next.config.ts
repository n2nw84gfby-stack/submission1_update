import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 将 pdf-parse 和 canvas 作为外部包处理（避免打包到客户端）
  serverExternalPackages: ['pdf-parse', 'canvas'],
};

export default nextConfig;
