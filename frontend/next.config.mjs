import createMDX from "@next/mdx";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ["js", "jsx", "ts", "tsx", "md", "mdx"],
  turbopack: {
    root: frontendRoot,
  },
  // The chat route reads its knowledge base from disk at request time.
  outputFileTracingIncludes: {
    "/ai/chat": ["./data/knowledge/**/*"],
  },
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
