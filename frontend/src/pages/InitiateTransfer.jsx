import { useEffect, useState } from "react";
import {
  Container, Typography, Stack, TextField, MenuItem, Button, Alert, Paper, CircularProgress,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import { titlesApi } from "../api/titles.js";
import { transfersApi } from "../api/transfers.js";
import { getTransferContract } from "../chain/contracts.js";

export default function InitiateTransfer() {
  const navigate = useNavigate();
  const [titles, setTitles] = useState(null);
  const [tokenId, setTokenId] = useState("");
  const [buyer, setBuyer] = useState("");
  const [priceEth, setPriceEth] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const all = await titlesApi.listMine();
        setTitles(all.filter((t) => t.status === "MINTED" && t.tokenId));
      } catch (err) { setError(err?.response?.data?.error ?? err.message); }
    })();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!tokenId) return setError("Choose one of your minted titles.");
    if (!ethers.isAddress(buyer)) return setError("Buyer wallet address is invalid.");

    setSubmitting(true);
    try {
      const contract = await getTransferContract();
      const priceWei = priceEth ? ethers.parseEther(priceEth) : 0n;

      const tx = await contract.initiateTransfer(BigInt(tokenId), buyer, priceWei);
      const receipt = await tx.wait();

      const ev = receipt.logs.map((l) => {
        try { return contract.interface.parseLog(l); } catch { return null; }
      }).find((p) => p?.name === "TransferInitiated");
      const transferId = ev?.args?.transferId?.toString();

      await transfersApi.recordInitiated({ transferId, txHash: receipt.hash });
      navigate("/dashboard/transfers");
    } catch (err) {
      setError(err?.shortMessage ?? err?.response?.data?.error ?? err?.message ?? "Initiation failed");
    } finally { setSubmitting(false); }
  }

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Initiate a transfer</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Pick one of your titles and the buyer's wallet address. After you submit, the buyer
        and a government official must approve before the title moves on-chain.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!titles && <CircularProgress />}
      {titles?.length === 0 && (
        <Alert severity="info">You have no minted titles to transfer yet.</Alert>
      )}

      {titles?.length > 0 && (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              <TextField select required label="Title to transfer"
                value={tokenId} onChange={(e) => setTokenId(e.target.value)}>
                {titles.map((t) => (
                  <MenuItem key={t.id} value={t.tokenId}>
                    {t.titleNumber} (Token #{t.tokenId}) · {t.size} {t.sizeUnit}
                  </MenuItem>
                ))}
              </TextField>
              <TextField required label="Buyer wallet address" placeholder="0x..."
                value={buyer} onChange={(e) => setBuyer(e.target.value)} />
              <TextField label="Price (ETH, optional)" type="number"
                inputProps={{ min: 0, step: "0.001" }}
                value={priceEth} onChange={(e) => setPriceEth(e.target.value)} />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ pt: 1 }}>
                <Button type="submit" variant="contained" disabled={submitting}>
                  {submitting ? "Confirming…" : "Initiate transfer"}
                </Button>
                <Button onClick={() => navigate("/dashboard/transfers")} disabled={submitting}>
                  Cancel
                </Button>
              </Stack>
            </Stack>
          </form>
        </Paper>
      )}
    </Container>
  );
}
