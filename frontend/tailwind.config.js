/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0F4C81",
        emergency: "#E63946",
        success: "#2A9D8F",
        warning: "#F4A261",
        surface: "#F8F9FA",
        ink: "#1D1D1D",
        night: "#07111f",
        surge: "#0F4C81",
        hazard: "#E63946",
        ember: "#F4A261",
        mist: "#EAF4FF",
        field: "#E8FBF7"
      },
      boxShadow: {
        soft: "0 20px 60px rgba(7, 17, 31, 0.14)",
        glow: "0 0 0 1px rgba(255,255,255,0.08), 0 18px 40px rgba(15, 76, 129, 0.25)"
      },
      fontFamily: {
        display: ["Poppins", "sans-serif"],
        body: ["Inter", "sans-serif"]
      },
      backgroundImage: {
        grid: "radial-gradient(circle at 1px 1px, rgba(15, 76, 129, 0.16) 1px, transparent 0)",
        "hero-mesh":
          "radial-gradient(circle at top left, rgba(15, 76, 129, 0.42), transparent 38%), radial-gradient(circle at top right, rgba(230, 57, 70, 0.18), transparent 28%), linear-gradient(135deg, #07111f 0%, #0F4C81 52%, #1C658C 100%)"
      }
    }
  },
  plugins: []
};
