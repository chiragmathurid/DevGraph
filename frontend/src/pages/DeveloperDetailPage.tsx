import { useParams } from "react-router-dom";
import { useAsync } from "../hooks/useAsync";
import { getDeveloper, getDeveloperNetwork } from "../api";
import {
  Card,
  CardContent,
  Typography,
  Box,
  Stack,
  Avatar,
  Divider,
  CircularProgress,
  Alert,
  Chip,
} from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import WorkIcon from "@mui/icons-material/Work";
import ApartmentIcon from "@mui/icons-material/Apartment";
import SkillChip from "../components/SkillChip";

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

export default function DeveloperDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dev = useAsync(() => getDeveloper(id!), [id]);
  const network = useAsync(() => getDeveloperNetwork(id!), [id]);

  if (dev.loading)
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress />
      </Box>
    );
  if (dev.error) return <Alert severity="error">{dev.error}</Alert>;
  if (!dev.data) return null;

  const maxStrength = Math.max(1, ...(network.data?.map((n) => n.strength) ?? [1]));

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Avatar sx={{ width: 64, height: 64, bgcolor: "primary.main", fontSize: 24, fontWeight: 700 }}>
          {initials(dev.data.name)}
        </Avatar>
        <Box>
          <Typography variant="h4">{dev.data.name}</Typography>
          {dev.data.companies.length > 0 && (
            <Stack direction="row" sx={{ alignItems: "center", gap: 0.5, mt: 0.5 }}>
              <ApartmentIcon fontSize="small" color="disabled" />
              <Typography color="text.secondary">
                {dev.data.companies.join(", ")}
              </Typography>
            </Stack>
          )}
        </Box>
      </Box>

      {/* Skills */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Skills
          </Typography>
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
            {dev.data.skills.map((s) => (
              <SkillChip key={s.name} name={s.name} level={s.level} />
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* Projects */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Projects
          </Typography>
          <Stack spacing={1}>
            {dev.data.projects.map((p) => (
              <Stack key={p} direction="row" sx={{ alignItems: "center", gap: 1 }}>
                <WorkIcon fontSize="small" color="disabled" />
                <Typography>{p}</Typography>
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* Network — the graph-powered part */}
      <Card sx={{ borderColor: "primary.main" }}>
        <CardContent>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1, mb: 0.5 }}>
            <GroupsIcon color="primary" />
            <Typography variant="h6">Network</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Developers connected through shared skills (2-hop graph traversal)
          </Typography>

          {network.loading && <CircularProgress size={20} />}
          {network.error && <Alert severity="error">{network.error}</Alert>}

          {network.data && network.data.length === 0 && (
            <Typography color="text.secondary">
              No shared-skill connections found yet.
            </Typography>
          )}

          {network.data && network.data.length > 0 && (
            <Stack spacing={1.5}>
              {network.data.map((n) => (
                <Box key={n.id}>
                  <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
                    <Stack direction="row" sx={{ alignItems: "center", gap: 1.5 }}>
                      <Avatar sx={{ width: 36, height: 36, bgcolor: "#20242F", fontSize: 14 }}>
                        {initials(n.name)}
                      </Avatar>
                      <Box>
                        <Typography sx={{ fontWeight: 600 }}>{n.name}</Typography>
                        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5, mt: 0.3 }}>
                          {n.sharedSkills.map((s) => (
                            <Chip key={s} label={s} size="small" variant="outlined" />
                          ))}
                        </Stack>
                      </Box>
                    </Stack>
                    <Chip
                      label={`${n.strength} shared`}
                      size="small"
                      sx={{
                        bgcolor: "#1E3A5F",
                        color: "primary.main",
                        fontWeight: 700,
                      }}
                    />
                  </Stack>
                  {/* simple relative-strength bar */}
                  <Box sx={{ height: 4, bgcolor: "#20242F", borderRadius: 2, mt: 1, overflow: "hidden" }}>
                    <Box
                      sx={{
                        height: "100%",
                        width: `${(n.strength / maxStrength) * 100}%`,
                        bgcolor: "primary.main",
                      }}
                    />
                  </Box>
                  <Divider sx={{ mt: 1.5, borderColor: "#20242F" }} />
                </Box>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}