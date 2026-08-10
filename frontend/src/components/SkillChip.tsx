import { Chip } from "@mui/material";

type Props = {
  name: string;
  level?: string; // "expert" | "intermediate" | "beginner" | undefined
};

const LEVEL_COLORS: Record<string, { bg: string; text: string }> = {
  expert: { bg: "#14532D", text: "#4ADE80" },
  intermediate: { bg: "#1E3A5F", text: "#7C9CFF" },
  beginner: { bg: "#3F2E12", text: "#F5B454" },
};

export default function SkillChip({ name, level }: Props) {
  const colors = level ? LEVEL_COLORS[level.toLowerCase()] : undefined;

  return (
    <Chip
      label={level ? `${name} · ${level}` : name}
      size="small"
      sx={{
        backgroundColor: colors?.bg ?? "#20242F",
        color: colors?.text ?? "#D1D5DB",
        fontWeight: 500,
        border: "1px solid",
        borderColor: colors ? `${colors.text}33` : "#2E323F",
      }}
    />
  );
}