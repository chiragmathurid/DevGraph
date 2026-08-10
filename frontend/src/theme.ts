import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#7C9CFF" },      // soft indigo — accents, links, buttons
    secondary: { main: "#4ADE80" },     // green — used for "expert" chips
    background: {
      default: "#0F1117",               // page background
      paper: "#171A23",                 // card background
    },
    text: {
      primary: "#F1F3F9",
      secondary: "#9CA3AF",
    },
  },
  shape: {
    borderRadius: 14,
  },
  typography: {
    fontFamily: `"Inter", "Segoe UI", Roboto, sans-serif`,
    h4: { fontWeight: 700 },
    h6: { fontWeight: 600 },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid #262A38",
          backgroundImage: "none",
          transition: "border-color 0.2s ease, transform 0.15s ease",
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: "#12141C",
          borderBottom: "1px solid #262A38",
        },
      },
    },
  },
});