import { useState } from "react";
import { Card, CardContent, Stack, Chip, Box, Typography, Button, Alert } from "@mui/material";
import { ethers } from "ethers";
import { useAuth } from "../auth/AuthContext.jsx";
import { subdivisionsApi } from "../api/subdivisions.js";
import { getSubdivisionContract } from "../chain/contracts.js";

const statusColor = { INITIATED: "warning", EXECUTED: "success", CANCELLED: "default" };
const shorten = (a) => (a ? `${a.slice(0, 8)}…${a.slice(-6)}` : "");

export default function SubdivisionRow({ row, onChange }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const isSeller = row.sellerWallet === user?.walletAddress;
  const isBuyer  = row.buyerWallet === user?.walletAddress;
  const isGov    = user?.role === "GOV_OFFICIAL";

  const canApproveBuyer = row.status === "INITIATED" && isBuyer && !row.buyerApproved;
  const canApproveGov   = row.status === "INITIATED" && isGov  && !row.govApproved;
  const canExecute      = row.status === "INITIATED" && row.buyerApproved && row.govApproved;
  const canCancel       = row.status === "INITIATED" && (isSeller || isBuyer || isGov);

  async function withTx(label, fn) {
    setError(null); setBusy(label);
    try {
      const tx = await fn();
      const receipt = await tx.wait();
      const updated = await subdivisionsApi.sync(row.id, receipt.hash);
      onChange?.(updated);
    } catch (err) {
      setError(err?.shortMessage ?? err?.response?.data?.error ?? err.message ?? "Action failed");
    } finally { setBusy(null); }
  }
  const approveBuyer = () => withTx("buyer", async () => (await getSubdivisionContract()).approveAsBuyer(row.subdivisionId));
  const approveGov   = () => withTx("gov",   async () => (await getSubdivisionContract()).approveAsGovOfficial(row.subdivisionId));
  const execute      = () => withTx("execute", async () => (await getSubdivisionContract()).executeSubdivision(row.subdivisionId));
  const cancel       = () => withTx("cancel", async () => (await getSubdivisionContract()).cancelSubdivision(row.subdivisionId, ethers.encodeBytes32String("CANCELLED")));

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
          <Typography variant="h3">Subdivision #{row.subdivisionId}</Typography>
          <Chip size="small" label={row.status} color={statusColor[row.status] ?? "default"} />
          <Chip size="small" variant="outlined" label={`Parent #${row.parentTokenId}`} />
          {row.newTokenId && <Chip size="small" color="success" label={`New #${row.newTokenId}`} />}
          {row.buyerApproved && <Chip size="small" color="success" label="Buyer ✓" />}
          {row.govApproved   && <Chip size="small" color="success" label="Gov ✓" />}
        </Stack>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, mb: 2 }}>
          <Box>
            <Typography variant="body2" color="text.secondary">Seller</Typography>
            <Typography sx={{ fontFamily: "monospace", fontSize: 14 }}>{shorten(row.sellerWallet)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">Buyer</Typography>
            <Typography sx={{ fontFamily: "monospace", fontSize: 14 }}>{shorten(row.buyerWallet)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">New parcel</Typography>
            <Typography>{row.newTitleNumber} · {row.newSize} {row.newSizeUnit}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">Parent residual</Typography>
            <Typography>{row.parentNewSize} (after carve-out)</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">Price</Typography>
            <Typography>
              {row.priceWei && row.priceWei !== "0" ? `${ethers.formatEther(row.priceWei)} ETH` : "—"}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">Initiated</Typography>
            <Typography>{row.initiatedAt ? new Date(row.initiatedAt).toLocaleString() : "—"}</Typography>
          </Box>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          flexWrap="wrap"
          useFlexGap
          sx={{ "& > .MuiButton-root": { width: { xs: "100%", sm: "auto" } } }}
        >
          {canApproveBuyer && <Button variant="contained" disabled={busy === "buyer"} onClick={approveBuyer}>{busy === "buyer" ? "Approving…" : "Approve as buyer"}</Button>}
          {canApproveGov   && <Button variant="contained" color="secondary" disabled={busy === "gov"} onClick={approveGov}>{busy === "gov" ? "Approving…" : "Approve as gov official"}</Button>}
          {canExecute      && <Button variant="contained" color="success" disabled={busy === "execute"} onClick={execute}>{busy === "execute" ? "Executing…" : "Execute subdivision"}</Button>}
          {canCancel       && <Button color="error" disabled={busy === "cancel"} onClick={cancel}>{busy === "cancel" ? "Cancelling…" : "Cancel"}</Button>}
        </Stack>
      </CardContent>
    </Card>
  );
}
