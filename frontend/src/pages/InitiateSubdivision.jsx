import { useEffect, useState } from "react";
import {
  Container, Typography, Stack, TextField, MenuItem, Button, Alert, Paper, CircularProgress, Divider,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import { titlesApi } from "../api/titles.js";
import { subdivisionsApi } from "../api/subdivisions.js";
import { getSubdivisionContract, SIZE_UNIT } from "../chain/contracts.js";

const COORD_SCALE = 1_000_000n;

function toScaledInt(maybeFloat) {
  if (!maybeFloat) return 0n;
  const n = Number(maybeFloat);
  if (!Number.isFinite(n)) return 0n;
  return BigInt(Math.round(n * Number(COORD_SCALE)));
}

const SIZE_UNITS = ["SQM", "HECTARES", "ACRES"];

export default function InitiateSubdivision() {
  const navigate = useNavigate();
  const [titles, setTitles] = useState(null);
  const [parentTokenId, setParentTokenId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    parentNewSize: "", buyer: "", priceEth: "",
    newTitleNumber: "", newSize: "", newSizeUnit: "SQM",
    newVillage: "", newLatitude: "", newLongitude: "", newAltitude: "",
    newDocCid: "",
  });
  const update = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    (async () => {
      try {
        const all = await titlesApi.listMine();
        setTitles(all.filter((t) => t.status === "MINTED" && t.tokenId));
      } catch (err) { setError(err?.response?.data?.error ?? err.message); }
    })();
  }, []);

  const parent = titles?.find((t) => t.tokenId === parentTokenId);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!parentTokenId) return setError("Choose a parent title.");
    if (!ethers.isAddress(form.buyer)) return setError("Buyer wallet is invalid.");
    if (!form.newTitleNumber.trim()) return setError("New title number is required.");

    const parentNewSize = Number(form.parentNewSize);
    const newSize = Number(form.newSize);
    if (!parentNewSize || parentNewSize <= 0) return setError("Residual size must be > 0.");
    if (!newSize || newSize <= 0) return setError("New parcel size must be > 0.");
    if (parent && parentNewSize >= Number(parent.size)) {
      return setError(`Residual must be less than the parent's current size (${parent.size}).`);
    }

    setSubmitting(true);
    try {
      const contract = await getSubdivisionContract();
      const priceWei = form.priceEth ? ethers.parseEther(form.priceEth) : 0n;

      const payload = {
        parentTokenId: BigInt(parentTokenId),
        parentNewSize: BigInt(parentNewSize),
        buyer: form.buyer,
        priceWei,
        newTitleNumber: form.newTitleNumber,
        newSize: BigInt(newSize),
        newSizeUnit: SIZE_UNIT[form.newSizeUnit] ?? 0,
        newLatitude: toScaledInt(form.newLatitude),
        newLongitude: toScaledInt(form.newLongitude),
        newAltitude: toScaledInt(form.newAltitude),
        newVillage: form.newVillage ?? "",
        newDocCid: form.newDocCid ?? "",
      };

      const tx = await contract.initiateSubdivision(payload);
      const receipt = await tx.wait();

      const ev = receipt.logs.map((l) => {
        try { return contract.interface.parseLog(l); } catch { return null; }
      }).find((p) => p?.name === "SubdivisionInitiated");
      const subdivisionId = ev?.args?.id?.toString();

      await subdivisionsApi.recordInitiated({ subdivisionId, txHash: receipt.hash });
      navigate("/dashboard/subdivisions");
    } catch (err) {
      setError(err?.shortMessage ?? err?.response?.data?.error ?? err?.message ?? "Initiation failed");
    } finally { setSubmitting(false); }
  }

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Initiate a subdivision</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Carve a sub-parcel off one of your titles. The original keeps its history at a smaller size;
        a brand-new NFT for the carve-out goes to the buyer once both buyer and a government official approve.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!titles && <CircularProgress />}
      {titles?.length === 0 && (
        <Alert severity="info">You have no minted titles to subdivide yet.</Alert>
      )}

      {titles?.length > 0 && (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              <TextField select required label="Parent title"
                value={parentTokenId} onChange={(e) => setParentTokenId(e.target.value)}>
                {titles.map((t) => (
                  <MenuItem key={t.id} value={t.tokenId}>
                    {t.titleNumber} (Token #{t.tokenId}) · {t.size} {t.sizeUnit}
                  </MenuItem>
                ))}
              </TextField>

              <TextField required type="number" label="Residual size of parent" inputProps={{ min: 1 }}
                value={form.parentNewSize} onChange={update("parentNewSize")}
                helperText={parent ? `Current: ${parent.size} ${parent.sizeUnit}` : ""}
                fullWidth
              />

              <Divider sx={{ my: 1 }}>New sub-parcel</Divider>

              <TextField required label="Buyer wallet address" placeholder="0x..."
                value={form.buyer} onChange={update("buyer")} />
              <TextField label="Price (ETH, optional)" type="number"
                inputProps={{ min: 0, step: "0.001" }}
                value={form.priceEth} onChange={update("priceEth")} />

              <TextField required label="New title number" placeholder="e.g. WKS-2024-001-A"
                value={form.newTitleNumber} onChange={update("newTitleNumber")} />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField required type="number" label="Sub-parcel size" inputProps={{ min: 1 }}
                  value={form.newSize} onChange={update("newSize")} sx={{ flex: 1 }} />
                <TextField select label="Unit" value={form.newSizeUnit} onChange={update("newSizeUnit")}
                  sx={{ width: { xs: "100%", sm: 200 } }}>
                  {SIZE_UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
                </TextField>
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField label="Village" value={form.newVillage} onChange={update("newVillage")} fullWidth />
                <TextField label="Document CID (optional)" value={form.newDocCid} onChange={update("newDocCid")} fullWidth />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField label="Latitude" value={form.newLatitude} onChange={update("newLatitude")} fullWidth />
                <TextField label="Longitude" value={form.newLongitude} onChange={update("newLongitude")} fullWidth />
                <TextField label="Altitude (m)" value={form.newAltitude} onChange={update("newAltitude")} fullWidth />
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ pt: 1 }}>
                <Button type="submit" variant="contained" disabled={submitting}>
                  {submitting ? "Confirming…" : "Initiate subdivision"}
                </Button>
                <Button onClick={() => navigate("/dashboard/subdivisions")} disabled={submitting}>Cancel</Button>
              </Stack>
            </Stack>
          </form>
        </Paper>
      )}
    </Container>
  );
}
