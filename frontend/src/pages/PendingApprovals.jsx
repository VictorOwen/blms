import { useEffect, useState } from "react";
import {
  Container, Typography, Card, CardContent, Stack, Chip, Button, Alert, Box, CircularProgress, TextField,
} from "@mui/material";
import { titlesApi } from "../api/titles.js";
import { getTitleRegistry, SIZE_UNIT } from "../chain/contracts.js";

const COORD_SCALE = 1_000_000n;

function toScaledInt(maybeFloat) {
  if (maybeFloat === undefined || maybeFloat === null || maybeFloat === "") return 0n;
  const n = Number(maybeFloat);
  if (!Number.isFinite(n)) return 0n;
  return BigInt(Math.round(n * Number(COORD_SCALE)));
}

export default function PendingApprovals() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [reasonById, setReasonById] = useState({});

  async function load() {
    setError(null);
    try { setItems(await titlesApi.listPending()); }
    catch (err) { setError(err?.response?.data?.error ?? err.message); }
  }
  useEffect(() => { load(); }, []);

  async function approveAndMint(parcel) {
    setError(null); setBusyId(parcel.id);
    try {
      const registry = await getTitleRegistry();
      const tx = await registry.mintTitle(
        parcel.ownerWallet,
        parcel.titleNumber,
        BigInt(parcel.size),
        SIZE_UNIT[parcel.sizeUnit] ?? 0,
        toScaledInt(parcel.latitude),
        toScaledInt(parcel.longitude),
        toScaledInt(parcel.altitude),
        parcel.village ?? "",
        parcel.documentCid ?? ""
      );
      const receipt = await tx.wait();

      // Pull the freshly minted tokenId from the TitleMinted event.
      const ev = receipt.logs.map((l) => {
        try { return registry.interface.parseLog(l); } catch { return null; }
      }).find((p) => p?.name === "TitleMinted");
      const tokenId = ev?.args?.tokenId?.toString();

      await titlesApi.recordMint(parcel.id, {
        tokenId,
        txHash: receipt.hash,
        blockNumber: Number(receipt.blockNumber),
      });
      await load();
    } catch (err) {
      setError(err?.response?.data?.error ?? err.shortMessage ?? err.message ?? "Mint failed");
    } finally { setBusyId(null); }
  }

  async function reject(parcel) {
    setError(null); setBusyId(parcel.id);
    try {
      await titlesApi.reject(parcel.id, reasonById[parcel.id] ?? "");
      await load();
    } catch (err) {
      setError(err?.response?.data?.error ?? err.message);
    } finally { setBusyId(null); }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Pending approvals</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Drafts awaiting government-official review. Approving mints the title NFT from your MetaMask.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!items && <CircularProgress />}
      {items?.length === 0 && <Alert severity="success">Nothing pending — queue is empty.</Alert>}

      <Stack spacing={2}>
        {items?.map((p) => (
          <Card key={p.id} variant="outlined">
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h3">{p.titleNumber}</Typography>
                <Chip size="small" label="DRAFT" color="warning" />
              </Stack>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, my: 2 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">Owner wallet</Typography>
                  <Typography sx={{ fontFamily: "monospace", fontSize: 14 }}>{p.ownerWallet}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">Size</Typography>
                  <Typography>{p.size} {p.sizeUnit}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">Location</Typography>
                  <Typography>
                    {[p.block && `Block ${p.block}`, p.plot && `Plot ${p.plot}`, p.village, p.parish, p.district]
                      .filter(Boolean).join(" · ")}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">Coordinates</Typography>
                  <Typography>
                    {p.latitude || "—"}, {p.longitude || "—"} · alt {p.altitude || "—"}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">Document CID</Typography>
                  <Typography sx={{ fontFamily: "monospace", fontSize: 12 }}>{p.documentCid}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">Document file</Typography>
                  <a href={`${import.meta.env.VITE_API_BASE_URL}/api/titles/${p.id}/document`}
                     target="_blank" rel="noreferrer">
                    {p.documentFilename || "view"}
                  </a>
                </Box>
              </Box>

              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                alignItems={{ md: "center" }}
              >
                <Button
                  variant="contained" color="primary"
                  disabled={busyId === p.id}
                  onClick={() => approveAndMint(p)}
                  fullWidth={false}
                  sx={{ width: { xs: "100%", md: "auto" } }}
                >
                  {busyId === p.id ? "Minting…" : "Approve & mint"}
                </Button>
                <TextField
                  size="small" placeholder="Rejection reason (optional)"
                  value={reasonById[p.id] ?? ""}
                  onChange={(e) => setReasonById((s) => ({ ...s, [p.id]: e.target.value }))}
                  sx={{ flex: 1, width: { xs: "100%", md: "auto" } }}
                />
                <Button
                  color="error" disabled={busyId === p.id} onClick={() => reject(p)}
                  sx={{ width: { xs: "100%", md: "auto" } }}
                >
                  Reject
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </Container>
  );
}
