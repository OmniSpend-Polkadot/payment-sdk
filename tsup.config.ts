import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  external: ["ethers", "react", "react-dom", "socket.io-client"],
  globals: {
    ethers: "ethers",
    react: "React",
    "react-dom": "ReactDOM",
  },
});
