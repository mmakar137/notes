import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.tsx"
import { useThemeStore } from "./store/themeState"
import "./main.css"

const applyTheme = (isDark: boolean) => {
  document.documentElement.classList.toggle("dark", isDark)
}

applyTheme(useThemeStore.getState().isDark)
useThemeStore.subscribe((state) => applyTheme(state.isDark))

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
