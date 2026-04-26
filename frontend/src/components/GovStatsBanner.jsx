import { useEffect, useState } from "react";
import { Box, Card, CardContent, Typography, Chip, Skeleton, Stack } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { statsApi } from "../api/search.js";

function StatCard({ label, value, color = "default", to }) {
  const inner = (
    <CardContent sx={{ textAlign: "center", py: 2.5 }}>
      <Typography variant="h2" sx={{ fontSize: "1.75rem", fontWeight: 700 }}>
        {value}
      </Typography>
      <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 0.5 }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        {color !== "default" && value > 0 && <Chip label="action" size="small" color={color} />}
      </Stack>
    </CardContent>
  );
  return (
    <Card variant="outlined" sx={{ flex: 1, ...(to ? { textDecoration: "none", "&:hover": { borderColor: "primary.main" } } : {}) }}
          {...(to ? { component: RouterLink, to } : {})}>
      {inner}
    </Card>
  );
}

export default function GovStatsBanner() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    statsApi.gov().then(setStats).catch(() => setStats({ error: true }));
  }, []);

  if (!stats) {
    return (
      <Stack direction="row" spacing={2} sx={{ mb: 4 }}>
        {[1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={92} sx={{ flex: 1 }} />)}
      </Stack>
    );
  }
  if (stats.error) return null;

  return (
    <Box sx={{ mb: 4 }}>
      <Typography variant="h3" sx={{ mb: 1 }}>Awaiting your action</Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
        <StatCard label="Pending titles" value={stats.pending.titles}
                  color={stats.pending.titles > 0 ? "warning" : "default"}
                  to="/dashboard/pending-approvals" />
        <StatCard label="Pending transfers" value={stats.pending.transfers}
                  color={stats.pending.transfers > 0 ? "warning" : "default"}
                  to="/dashboard/pending-transfers" />
        <StatCard label="Pending subdivisions" value={stats.pending.subdivisions}
                  color={stats.pending.subdivisions > 0 ? "warning" : "default"}
                  to="/dashboard/pending-subdivisions" />
      </Stack>

      <Typography variant="h3" sx={{ mb: 1 }}>Lifetime activity</Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <StatCard label="Minted titles" value={stats.lifetime.mintedTitles} />
        <StatCard label="Rejected applications" value={stats.lifetime.rejectedTitles} />
        <StatCard label="Executed transfers" value={stats.lifetime.executedTransfers} />
        <StatCard label="Executed subdivisions" value={stats.lifetime.executedSubdivisions} />
      </Stack>
    </Box>
  );
}
