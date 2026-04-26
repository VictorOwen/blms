import { useState, useEffect, useRef } from "react";
import { Container, Typography, TextField, Button, Box, Alert, Card, CardContent, Chip, Stack, Divider, List, ListItem, ListItemText } from "@mui/material";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";

function formatTimestamp(unixSeconds) {
  return new Date(unixSeconds * 1000).toLocaleString();
}

function shorten(addr) {
  return addr ? `${addr.slice(0, 8)}…${addr.slice(-6)}` : "";
}

export default function Verify() {
  const [searchParams] = useSearchParams();
  const initial = searchParams.get("titleNumber") ?? "";
  const [titleNumber, setTitleNumber] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const triggered = useRef(false);

  async function lookup(value) {
    const v = (value ?? "").trim();
    if (!v) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const { data } = await api.get(`/api/verify/title/${encodeURIComponent(v)}`);
      setResult(data);
    } catch (err) {
      if (err?.response?.status === 404) setResult({ exists: false });
      else setError(err?.response?.data?.error ?? err?.message ?? "Verification failed");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    if (initial && !triggered.current) {
      triggered.current = true;
      lookup(initial);
    }
  }, [initial]);

  function onSubmit(e) {
    e.preventDefault();
    lookup(titleNumber);
  }

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Verify a land title</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Enter a title number to confirm its current owner and view the full ownership history.
        No account is needed.
      </Typography>

      <Box
        component="form"
        onSubmit={onSubmit}
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          mb: 4,
        }}
      >
        <TextField
          label="Title number"
          placeholder="e.g. WKS-2024-001"
          fullWidth
          value={titleNumber}
          onChange={(e) => setTitleNumber(e.target.value)}
          disabled={loading}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={loading || !titleNumber.trim()}
          sx={{ minWidth: { sm: 120 } }}
        >
          {loading ? "Checking…" : "Verify"}
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {result && !result.exists && (
        <Alert severity="warning">No title found for that number.</Alert>
      )}

      {result?.exists && (
        <Card variant="outlined">
          <CardContent>
            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
              <Typography variant="h2">{result.title.titleNumber}</Typography>
              <Chip label={`Token #${result.tokenId}`} size="small" />
              <Chip label="Verified on-chain" color="success" size="small" />
            </Stack>

            <Typography variant="body2" color="text.secondary">Current owner</Typography>
            <Typography sx={{ fontFamily: "monospace", mb: 2, wordBreak: "break-all" }}>
              {result.currentOwner}
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" },
                gap: 2,
                mb: 2,
              }}
            >
              <Box>
                <Typography variant="body2" color="text.secondary">Size</Typography>
                <Typography>{result.title.size} {result.title.sizeUnit}</Typography>
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">Village</Typography>
                <Typography>{result.title.village}</Typography>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary">Document CID</Typography>
                <Typography sx={{ fontFamily: "monospace", wordBreak: "break-all" }}>
                  {result.title.documentCid || "—"}
                </Typography>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="h3" gutterBottom>Ownership history</Typography>
            <List dense>
              {result.history.map((h, i) => (
                <ListItem key={i} disableGutters>
                  <ListItemText
                    primary={
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Chip label={h.reason || "EVENT"} size="small" />
                        <Typography sx={{ fontFamily: "monospace", fontSize: { xs: 12, sm: 14 } }}>
                          {shorten(h.owner)}
                        </Typography>
                      </Stack>
                    }
                    secondary={formatTimestamp(h.timestamp)}
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
