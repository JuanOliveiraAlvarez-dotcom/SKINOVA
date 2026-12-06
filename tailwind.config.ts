import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        skinova: {
          green: "#FFA31A",
          orange: "#FF7138",
          ink: "#0d0e14",
          panel: "#181a24",
          card: "#1f2230"
        }
      }
    }
  },
  plugins: []
};

export default config;
