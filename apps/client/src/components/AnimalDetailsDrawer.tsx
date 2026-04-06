import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import {
  Box,
  Button,
  Divider,
  Drawer,
  Stack,
  Typography,
} from "@mui/material";
import { AnimalDetailsPanel } from "./AnimalDetailsPanel";

type AnimalDetailsDrawerProps = {
  animalId: string | null;
  onClose: () => void;
  open: boolean;
};

export function AnimalDetailsDrawer({
  animalId,
  onClose,
  open,
}: AnimalDetailsDrawerProps) {
  return (
    <Drawer
      anchor="right"
      open={open && Boolean(animalId)}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      PaperProps={{
        sx: {
          width: "100%",
          maxWidth: 520,
        },
      }}
    >
      <Stack sx={{ height: "100%" }}>
        <Box sx={{ p: 2 }}>
          <Button startIcon={<ArrowBackRoundedIcon />} onClick={onClose}>
            Back to animals
          </Button>
          <Stack spacing={0.5} sx={{ mt: 1.5 }}>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Animal details
            </Typography>
            <Typography sx={{ color: "text.secondary" }}>
              Full listing details load only after you open an animal.
            </Typography>
          </Stack>
        </Box>
        <Divider />
        <Box sx={{ flex: 1, overflowY: "auto", p: 2.5 }}>
          <AnimalDetailsPanel animalId={animalId} />
        </Box>
      </Stack>
    </Drawer>
  );
}
