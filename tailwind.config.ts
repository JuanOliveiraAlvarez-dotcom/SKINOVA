import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        skinova: {
          green: "#A3F65C",
          orange: "#FF7138",
          ink: "#101210",
          panel: "#191D19",
          card: "#202620"
        }
      }
    }
  },
  plugins: []
};

export default config;
