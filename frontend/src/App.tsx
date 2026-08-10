import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { AppBar, Toolbar, Typography, Container, Box } from "@mui/material";
import HubIcon from "@mui/icons-material/Hub";
import DevelopersPage from "./pages/DevelopersPage";
import DeveloperDetailPage from "./pages/DeveloperDetailPage";

export default function App() {
  return (
    <BrowserRouter>
      <AppBar position="sticky" elevation={0}>
        <Toolbar>
          <Box
            component={Link}
            to="/"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <HubIcon color="primary" />
            <Typography variant="h6" component="span">
              DevGraph
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 4 }}>
        <Routes>
          <Route path="/" element={<DevelopersPage />} />
          <Route path="/developers/:id" element={<DeveloperDetailPage />} />
        </Routes>
      </Container>
    </BrowserRouter>
  );
}