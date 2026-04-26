import { useState } from "react";
import {
  Container, Typography, Stack, TextField, Button, Box, Alert, Card, CardContent, Chip,
  CircularProgress, Pagination,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { searchApi } from "../api/search.js";

const PAGE_SIZE = 10;

const shorten = (a) => (a ? `${a.slice(0, 8)}…${a.slice(-6)}` : "");

export default function Search() {
  const [filters, setFilters] = useState({ titleNumber: "", owner: "", village: "", district: "" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  const update = (k) => (e) => setFilters((s) => ({ ...s, [k]: e.target.value }));

  async function runSearch(targetPage = 1) {
    setError(null); setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v && v.trim())
      );
      params.limit = PAGE_SIZE;
      params.offset = (targetPage - 1) * PAGE_SIZE;
      const result = await searchApi.titles(params);
      setData(result);
      setPage(targetPage);
    } catch (err) {
      setError(err?.response?.data?.error ?? err.message);
    } finally { setLoading(false); }
  }

  function onSubmit(e) {
    e.preventDefault();
    runSearch(1);
  }

  function clearFilters() {
    setFilters({ titleNumber: "", owner: "", village: "", district: "" });
    setData(null); setPage(1);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 0;

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Search the registry</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Browse all minted land titles. Click any result to see the chain-verified record.
        No login required.
      </Typography>

      <Box component="form" onSubmit={onSubmit} sx={{ mb: 4 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField label="Title number" placeholder="WKS-2024-..." fullWidth
            value={filters.titleNumber} onChange={update("titleNumber")} />
          <TextField label="Owner wallet" placeholder="0x..." fullWidth
            value={filters.owner} onChange={update("owner")} />
          <TextField label="Village" fullWidth
            value={filters.village} onChange={update("village")} />
          <TextField label="District" fullWidth
            value={filters.district} onChange={update("district")} />
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 2 }}>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? "Searching…" : "Search"}
          </Button>
          <Button onClick={clearFilters} disabled={loading}>Clear</Button>
        </Stack>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {loading && <CircularProgress />}

      {data && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {data.total} match{data.total === 1 ? "" : "es"}
          </Typography>

          {data.results.length === 0 && (
            <Alert severity="info">No matching titles found.</Alert>
          )}

          <Stack spacing={2}>
            {data.results.map((p) => (
              <Card key={p.titleNumber} variant="outlined">
                <CardContent>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    justifyContent="space-between"
                    alignItems={{ xs: "flex-start", sm: "center" }}
                    spacing={1}
                    sx={{ mb: 1 }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Typography variant="h3">{p.titleNumber}</Typography>
                      <Chip size="small" label={`Token #${p.tokenId}`} />
                    </Stack>
                    <Button
                      size="small"
                      component={RouterLink}
                      to={`/verify?titleNumber=${encodeURIComponent(p.titleNumber)}`}
                    >
                      View on chain →
                    </Button>
                  </Stack>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 2 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" color="text.secondary">Owner</Typography>
                      <Typography sx={{ fontFamily: "monospace", fontSize: 14 }}>{shorten(p.ownerWallet)}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="body2" color="text.secondary">Size</Typography>
                      <Typography>{p.size} {p.sizeUnit}</Typography>
                    </Box>
                    <Box>
                      <Typography variant="body2" color="text.secondary">Location</Typography>
                      <Typography>
                        {[p.village, p.parish, p.district].filter(Boolean).join(" · ") || "—"}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Stack>

          {totalPages > 1 && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_e, p) => runSearch(p)}
                disabled={loading}
              />
            </Box>
          )}
        </>
      )}
    </Container>
  );
}
