import { useEffect, useState } from "react";
import {
  Container, Typography, Card, CardContent, Stack, Chip, Button, Alert, Box, CircularProgress,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { titlesApi } from "../api/titles.js";

const statusColor = { DRAFT: "warning", MINTED: "success", REJECTED: "error" };

export default function MyTitles() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try { setItems(await titlesApi.listMine()); }
    catch (err) { setError(err?.response?.data?.error ?? err.message); }
  }
  useEffect(() => { load(); }, []);

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h1">My titles</Typography>
        <Button component={RouterLink} to="/dashboard/create-title" variant="contained">
          Register new title
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!items && <CircularProgress />}
      {items?.length === 0 && (
        <Alert severity="info">You haven't registered any titles yet.</Alert>
      )}

      <Stack spacing={2}>
        {items?.map((p) => (
          <Card key={p.id} variant="outlined">
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                    <Typography variant="h3">{p.titleNumber}</Typography>
                    <Chip size="small" label={p.status} color={statusColor[p.status] ?? "default"} />
                    {p.tokenId && <Chip size="small" label={`Token #${p.tokenId}`} />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {p.size} {p.sizeUnit} · {p.village || "—"}, {p.district}
                  </Typography>
                  {p.status === "REJECTED" && p.rejectionReason && (
                    <Alert severity="warning" sx={{ mt: 1 }}>Reason: {p.rejectionReason}</Alert>
                  )}
                  {p.status === "MINTED" && p.mintTxHash && (
                    <Typography variant="caption" sx={{ fontFamily: "monospace", display: "block", mt: 1 }}>
                      tx {p.mintTxHash.slice(0, 10)}…{p.mintTxHash.slice(-8)}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </Container>
  );
}
