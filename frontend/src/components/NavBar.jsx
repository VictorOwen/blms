import { useState } from "react";
import {
  AppBar, Toolbar, Typography, Button, Box, Chip, Stack, IconButton,
  Drawer, List, ListItem, ListItemButton, ListItemText, Divider,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

function shorten(addr) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

export default function NavBar() {
  const { user, isAuthenticated, isConnecting, signIn, signOut } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const closeDrawer = () => setDrawerOpen(false);

  const navLinks = [
    { to: "/verify", label: "Verify" },
    { to: "/search", label: "Search" },
    ...(isAuthenticated ? [{ to: "/dashboard", label: "Dashboard" }] : []),
  ];

  const authButton = isAuthenticated ? (
    <Stack direction="row" spacing={1} alignItems="center">
      <Chip
        label={`${user?.role ?? "USER"} · ${shorten(user?.walletAddress)}`}
        size="small"
        color="primary"
        variant="outlined"
        sx={{ display: { xs: "none", lg: "flex" } }}
      />
      <Button
        onClick={() => { signOut(); navigate("/"); closeDrawer(); }}
        color="inherit"
        size="small"
      >
        Sign out
      </Button>
    </Stack>
  ) : (
    <Button
      variant="contained"
      onClick={signIn}
      disabled={isConnecting}
      size="small"
    >
      {isConnecting ? "Signing in…" : "Connect MetaMask"}
    </Button>
  );

  return (
    <AppBar position="sticky">
      <Toolbar sx={{ gap: { xs: 1, sm: 2 }, px: { xs: 1.5, sm: 3 } }}>
        <Typography
          variant="h3"
          component={RouterLink}
          to="/"
          sx={{
            flexShrink: 0,
            color: "primary.main",
            textDecoration: "none",
            fontSize: { xs: "1.1rem", sm: "1.25rem" },
          }}
        >
          BLMS
        </Typography>

        {/* Desktop nav: hidden on xs/sm */}
        <Stack direction="row" spacing={1} sx={{ flexGrow: 1, display: { xs: "none", md: "flex" } }}>
          {navLinks.map((l) => (
            <Button key={l.to} component={RouterLink} to={l.to} color="inherit">
              {l.label}
            </Button>
          ))}
        </Stack>

        {/* Spacer for mobile so the auth button hugs the right */}
        <Box sx={{ flexGrow: 1, display: { xs: "block", md: "none" } }} />

        <Box>{authButton}</Box>

        {/* Hamburger on xs/sm */}
        <IconButton
          edge="end"
          color="inherit"
          aria-label="open menu"
          onClick={() => setDrawerOpen(true)}
          sx={{ display: { xs: "inline-flex", md: "none" }, ml: 0.5 }}
        >
          <MenuIcon />
        </IconButton>
      </Toolbar>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={closeDrawer}
        sx={{ "& .MuiDrawer-paper": { width: 260 } }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1 }}>
          <Typography variant="h3" sx={{ color: "primary.main" }}>BLMS</Typography>
          <IconButton onClick={closeDrawer} aria-label="close menu">
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider />
        {isAuthenticated && (
          <Box sx={{ px: 2, py: 2 }}>
            <Typography variant="body2" color="text.secondary">Signed in</Typography>
            <Chip
              label={`${user?.role ?? "USER"} · ${shorten(user?.walletAddress)}`}
              size="small" color="primary" variant="outlined" sx={{ mt: 0.5 }}
            />
          </Box>
        )}
        <Divider />
        <List>
          {navLinks.map((l) => (
            <ListItem key={l.to} disablePadding>
              <ListItemButton component={RouterLink} to={l.to} onClick={closeDrawer}>
                <ListItemText primary={l.label} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Drawer>
    </AppBar>
  );
}
