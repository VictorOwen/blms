import { createTheme, responsiveFontSizes } from "@mui/material/styles";

let base = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#0b6e4f" },   // Uganda-flag green nod
    secondary: { main: "#1c1c1e" },
    background: { default: "#f6f7f9" },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
    h1: { fontSize: "2rem", fontWeight: 700 },
    h2: { fontSize: "1.5rem", fontWeight: 700 },
    h3: { fontSize: "1.25rem", fontWeight: 600 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { textTransform: "none", fontWeight: 600 } } },
    MuiAppBar: { defaultProps: { color: "default", elevation: 0 }, styleOverrides: { root: { borderBottom: "1px solid #e5e7eb" } } },
    MuiContainer: {
      styleOverrides: {
        root: {
          paddingLeft: 16,
          paddingRight: 16,
          "@media (min-width: 600px)": { paddingLeft: 24, paddingRight: 24 },
        },
      },
    },
  },
});

// Auto-shrink h1/h2/h3 etc. on small screens.
export const theme = responsiveFontSizes(base, { factor: 2.5 });
