import { Container, Typography, Card, CardContent, Stack, Chip, Box, Button } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import GovStatsBanner from "../components/GovStatsBanner.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const isGov = user?.role === "GOV_OFFICIAL";

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "flex-start" }}
        spacing={2}
        sx={{ mb: 4 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h1" gutterBottom>Dashboard</Typography>
          <Typography color="text.secondary" sx={{ wordBreak: "break-all" }}>
            Signed in as <b>{user?.role}</b> — {user?.walletAddress}
          </Typography>
        </Box>
        <Chip label={isGov ? "Government official" : "Land owner"} color={isGov ? "secondary" : "primary"} />
      </Stack>

      {isGov && <GovStatsBanner />}

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 3 }}>
        {!isGov && (
          <>
            <ActionCard
              title="Register a new title"
              body="Submit your parcel details and supporting deed for government review."
              cta="Start application" to="/dashboard/create-title"
            />
            <ActionCard
              title="My titles"
              body="See your draft, rejected, and minted land titles."
              cta="View my titles" to="/dashboard/my-titles"
            />
            <ActionCard
              title="Initiate transfer"
              body="Sell or hand over one of your minted titles to another wallet."
              cta="Start transfer" to="/dashboard/transfers/new"
            />
            <ActionCard
              title="My transfers"
              body="Track sales you initiated and inbound transfers awaiting your buyer-approval."
              cta="View transfers" to="/dashboard/transfers"
            />
            <ActionCard
              title="Subdivide a parcel"
              body="Carve a sub-parcel off one of your titles and sell just that portion."
              cta="Start subdivision" to="/dashboard/subdivisions/new"
            />
            <ActionCard
              title="My subdivisions"
              body="Track subdivisions you initiated or are part of as a buyer."
              cta="View subdivisions" to="/dashboard/subdivisions"
            />
          </>
        )}
        {isGov && (
          <>
            <ActionCard
              title="Pending title approvals"
              body="Review draft titles waiting on a government-official sign-off."
              cta="Open queue" to="/dashboard/pending-approvals"
            />
            <ActionCard
              title="Pending transfer approvals"
              body="Sales waiting on government-official sign-off before they can execute."
              cta="Open queue" to="/dashboard/pending-transfers"
            />
            <ActionCard
              title="My titles"
              body="Any parcels held under your wallet (rare for officials)."
              cta="View my titles" to="/dashboard/my-titles"
            />
            <ActionCard
              title="My transfers"
              body="Transfers where your wallet is buyer or seller."
              cta="View transfers" to="/dashboard/transfers"
            />
            <ActionCard
              title="Pending subdivisions"
              body="Subdivisions waiting on government-official sign-off."
              cta="Open queue" to="/dashboard/pending-subdivisions"
            />
          </>
        )}
      </Box>
    </Container>
  );
}

function ActionCard({ title, body, cta, to }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h3" gutterBottom>{title}</Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>{body}</Typography>
        <Button component={RouterLink} to={to} variant="contained" size="small">{cta}</Button>
      </CardContent>
    </Card>
  );
}
