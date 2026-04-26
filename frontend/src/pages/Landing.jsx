import { Box, Container, Typography, Button, Grid, Card, CardContent, Stack } from "@mui/material";
import VerifiedIcon from "@mui/icons-material/Verified";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import LockIcon from "@mui/icons-material/Lock";
import { Link as RouterLink } from "react-router-dom";

const features = [
  { icon: <VerifiedIcon color="primary" />, title: "Public verification",
    body: "Anyone can verify a title's owner and complete history. No login required." },
  { icon: <LockIcon color="primary" />, title: "Tamper-evident records",
    body: "Each parcel is an NFT on chain. Every change is signed, timestamped, immutable." },
  { icon: <SwapHorizIcon color="primary" />, title: "Multi-party transfers",
    body: "Sales need buyer + seller + government approval before the title moves." },
];

export default function Landing() {
  return (
    <Container maxWidth="lg" sx={{ py: 8 }}>
      <Box sx={{ textAlign: "center", mb: 8 }}>
        <Typography variant="h1" gutterBottom>
          Blockchain-based land titles for Wakiso
        </Typography>
        <Typography variant="body1" sx={{ color: "text.secondary", maxWidth: 720, mx: "auto", mb: 4 }}>
          A proof-of-concept land management system that uses Ethereum smart contracts to fight title fraud,
          forged deeds, and the opacity of paper-based registries.
        </Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="center">
          <Button component={RouterLink} to="/verify" variant="contained" size="large">
            Verify a title
          </Button>
          <Button component={RouterLink} to="/login" variant="outlined" size="large">
            Sign in as land owner
          </Button>
        </Stack>
      </Box>

      <Grid container spacing={3}>
        {features.map((f) => (
          <Grid item xs={12} md={4} key={f.title}>
            <Card variant="outlined" sx={{ height: "100%" }}>
              <CardContent>
                <Box sx={{ mb: 1 }}>{f.icon}</Box>
                <Typography variant="h3" gutterBottom>{f.title}</Typography>
                <Typography variant="body2" color="text.secondary">{f.body}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
