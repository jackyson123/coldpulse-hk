import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ice: "#5EE7FF",
        frost: "#A9DCF5",
        void: "#04080F",
        snow: "#EAF7FF",
      },
    },
  },
  plugins: [],
};

export default config;
