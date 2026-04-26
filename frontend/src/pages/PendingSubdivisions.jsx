import { useEffect, useState } from "react";
import { Container, Typography, Stack, Alert, CircularProgress } from "@mui/material";
import { subdivisionsApi } from "../api/subdivisions.js";
import SubdivisionRow from "../components/SubdivisionRow.jsx";

export default function PendingSubdivisions() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    setError(null);
    try { setItems(await subdivisionsApi.listPendingGov()); }
    catch (err) { setError(err?.response?.data?.error ?? err.message); }
  }
  useEffect(() => { load(); }, []);

  function replaceItem(updated) {
    setItems((arr) => arr?.map((r) => (r.id === updated.id ? updated : r)));
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Pending subdivisions</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Subdivisions awaiting government-official approval.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!items && <CircularProgress />}
      {items?.length === 0 && <Alert severity="success">Queue is empty.</Alert>}

      <Stack spacing={2}>
        {items?.map((row) => <SubdivisionRow key={row.id} row={row} onChange={replaceItem} />)}
      </Stack>
    </Container>
  );
}
