import { useState } from "react";
import {
  Container, Typography, TextField, Button, MenuItem, Stack, Alert, Box, Paper,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { titlesApi } from "../api/titles.js";

const SIZE_UNITS = ["SQM", "HECTARES", "ACRES"];

const initial = {
  titleNumber: "",
  size: "",
  sizeUnit: "SQM",
  village: "",
  parish: "",
  subcounty: "",
  county: "",
  district: "Wakiso",
  block: "",
  plot: "",
  latitude: "",
  longitude: "",
  altitude: "",
};

export default function CreateTitle() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function update(field) {
    return (e) => setForm((s) => ({ ...s, [field]: e.target.value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!file) return setError("Please attach a supporting document (PDF, PNG, JPG, or WebP).");
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => v !== "" && fd.append(k, v));
      fd.append("document", file);
      await titlesApi.create(fd);
      navigate("/dashboard/my-titles");
    } catch (err) {
      setError(err?.response?.data?.error ?? err?.message ?? "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Typography variant="h1" gutterBottom>Register a new land title</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Submit your application — a government official will review and mint the title on-chain.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Box component="form" onSubmit={onSubmit}>
          <Stack spacing={2}>
            <TextField
              required label="Title number" placeholder="e.g. WKS-2024-002"
              value={form.titleNumber} onChange={update("titleNumber")}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                required type="number" label="Size" inputProps={{ min: 1 }}
                value={form.size} onChange={update("size")} sx={{ flex: 1 }}
              />
              <TextField
                select label="Unit" value={form.sizeUnit} onChange={update("sizeUnit")}
                sx={{ width: { xs: "100%", sm: 200 } }}
              >
                {SIZE_UNITS.map((u) => <MenuItem key={u} value={u}>{u}</MenuItem>)}
              </TextField>
            </Stack>

            <Typography variant="h3" sx={{ pt: 1 }}>Location</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label="Village" value={form.village} onChange={update("village")} fullWidth />
              <TextField label="Parish" value={form.parish} onChange={update("parish")} fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label="Subcounty" value={form.subcounty} onChange={update("subcounty")} fullWidth />
              <TextField label="County" value={form.county} onChange={update("county")} fullWidth />
              <TextField label="District" value={form.district} onChange={update("district")} fullWidth />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label="Block" value={form.block} onChange={update("block")} sx={{ flex: 1 }} />
              <TextField label="Plot" value={form.plot} onChange={update("plot")} sx={{ flex: 1 }} />
            </Stack>

            <Typography variant="h3" sx={{ pt: 1 }}>Coordinates (optional)</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField label="Latitude" value={form.latitude} onChange={update("latitude")} fullWidth />
              <TextField label="Longitude" value={form.longitude} onChange={update("longitude")} fullWidth />
              <TextField label="Altitude (m)" value={form.altitude} onChange={update("altitude")} fullWidth />
            </Stack>

            <Typography variant="h3" sx={{ pt: 1 }}>Supporting document</Typography>
            <Button variant="outlined" component="label">
              {file ? `Selected: ${file.name}` : "Choose file (PDF / PNG / JPG)"}
              <input
                type="file" hidden
                accept="application/pdf,image/png,image/jpeg,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </Button>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ pt: 2 }}>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit application"}
              </Button>
              <Button onClick={() => navigate("/dashboard")} disabled={submitting}>Cancel</Button>
            </Stack>
          </Stack>
        </Box>
      </Paper>
    </Container>
  );
}
