import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { ink: "#080b12", panel: "#101621", line: "#202a3a", accent: "#8b5cf6" } } },
  plugins: []
};
export default config;
