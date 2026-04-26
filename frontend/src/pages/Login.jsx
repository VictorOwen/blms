import { useEffect } from "react";
import { Container, Typography, Button, Alert, Stack, Box } from "@mui/material";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function Login() {
  const { signIn, isAuthenticated, isConnecting, error } = useAuth();
  const location = useLocation();
  const from = location.state?.from ?? "/dashboard";

  useEffect(() => {
    document.title = "Sign in · BLMS";
  }, []);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const hasMetaMask = typeof window !== "undefined" && Boolean(window.ethereum);

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h1" gutterBottom>Sign in</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Sign a one-time message with MetaMask to prove control of your wallet.
        Signing is free — no transaction is sent.
      </Typography>

      {!hasMetaMask && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          MetaMask not detected. Install the browser extension from{" "}
          <a href="https://metamask.io" target="_blank" rel="noreferrer">metamask.io</a> to continue.
        </Alert>
      )}

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Stack spacing={2}>
        <Button
          variant="contained"
          size="large"
          disabled={!hasMetaMask || isConnecting}
          onClick={signIn}
        >
          {isConnecting ? "Waiting for signature…" : "Connect MetaMask & sign in"}
        </Button>
        <Box>
          <Typography variant="body2" color="text.secondary">
            New here? Connecting will create your account automatically.
            Default role is <b>Land owner</b>; government-official access is granted manually.
          </Typography>
        </Box>
      </Stack>
    </Container>
  );
}
