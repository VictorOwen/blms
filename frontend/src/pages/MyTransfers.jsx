import { useEffect, useState } from "react";
import { Container, Typography, Stack, Button, Alert, CircularProgress } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { transfersApi } from "../api/transfers.js";
import TransferRow from "../components/TransferRow.jsx";

export default function MyTransfers() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try { setItems(await transfersApi.listMine()); }
    catch (err) { setError(err?.response?.data?.error ?? err.message); }
  }
  useEffect(() => { load(); }, []);

  function replaceItem(updated) {
    setItems((arr) => arr?.map((r) => (r.id === updated.id ? updated : r)));
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h1">My transfers</Typography>
        <Button component={RouterLink} to="/dashboard/transfers/new" variant="contained">
          Initiate new transfer
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!items && <CircularProgress />}
      {items?.length === 0 && (
        <Alert severity="info">No transfers yet. Click "Initiate new transfer" to start one.</Alert>
      )}

      <Stack spacing={2}>
        {items?.map((row) => (
          <TransferRow key={row.id} row={row} onChange={replaceItem} />
        ))}
      </Stack>
    </Container>
  );
}
