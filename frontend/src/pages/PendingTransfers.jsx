import { useEffect, useState } from "react";
import { Container, Typography, Stack, Alert, CircularProgress } from "@mui/material";
import { transfersApi } from "../api/transfers.js";
import TransferRow from "../components/TransferRow.jsx";

export default function PendingTransfers() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try { setItems(await transfersApi.listPendingGov()); }
    catch (err) { setError(err?.response?.data?.error ?? err.message); }
  }
  useEffect(() => { load(); }, []);

  function replaceItem(updated) {
    setItems((arr) => arr?.filter((r) => r.id !== updated.id || updated.status === "INITIATED")
                      .map((r) => (r.id === updated.id ? updated : r)));
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Pending transfers</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Transfers awaiting government-official approval. Approving signs the on-chain action from your MetaMask.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!items && <CircularProgress />}
      {items?.length === 0 && <Alert severity="success">Queue is empty.</Alert>}

      <Stack spacing={2}>
        {items?.map((row) => (
          <TransferRow key={row.id} row={row} onChange={replaceItem} />
        ))}
      </Stack>
    </Container>
  );
}
