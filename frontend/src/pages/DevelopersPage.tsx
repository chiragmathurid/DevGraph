import { Link } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { getDevelopers } from "../api";
import {
  Card,
  CardActionArea,
  CardContent,
  Avatar,
  Typography,
  Box,
  Stack,
  CircularProgress,
  Alert,
} from "@mui/material";
import SkillChip from "../components/SkillChip";

// turns "Asha Rao" into "AR" for the avatar
function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function DevelopersPage() {
  const { data, loading, error } = useAsync(getDevelopers, []);

  if (loading)
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress />
      </Box>
    );

  if (error)
    return (
      <Alert severity="error" sx={{ mt: 4 }}>
        {error}
      </Alert>
    );

  if (!data || data.length === 0)
    return (
      <Typography color="text.secondary" align="center" sx={{ py: 10 }}>
        No developers found. Run the seed script to add sample data.
      </Typography>
    );

  return (
    <>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Developers
      </Typography>

      <Stack spacing={2}>
        {data.map((dev) => (
          <Card key={dev.id}>
            <CardActionArea component={Link} to={`/developers/${dev.id}`}>
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Avatar sx={{ bgcolor: "primary.main", fontWeight: 700 }}>
                    {initials(dev.name)}
                  </Avatar>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h6">{dev.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {dev.skills.length} skill{dev.skills.length !== 1 && "s"}
                    </Typography>
                  </Box>
                </Box>
                <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1, mt: 2 }}>
                  {dev.skills.map((s) => (
                    <SkillChip key={s} name={s} />
                  ))}
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </>
  );
}