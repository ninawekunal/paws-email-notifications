import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { DialogTitle, IconButton, Stack, Typography } from "@mui/material";

type ClosableDialogTitleProps = {
  description?: string;
  onClose: () => void;
  title: string;
};

export function ClosableDialogTitle({
  description,
  onClose,
  title,
}: ClosableDialogTitleProps) {
  return (
    <DialogTitle sx={{ pr: 1.5, py: 2 }}>
      <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="flex-start">
        <Stack spacing={0.5}>
          <Typography component="div" variant="h6" sx={{ fontWeight: 800 }}>
            {title}
          </Typography>
          {description ? (
            <Typography variant="body2" sx={{ color: "text.secondary", maxWidth: 600 }}>
              {description}
            </Typography>
          ) : null}
        </Stack>
        <IconButton aria-label="Close dialog" onClick={onClose} size="small" sx={{ mt: 0.5 }}>
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>
    </DialogTitle>
  );
}
