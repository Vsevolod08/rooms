import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  Typography,
} from "@mui/material";
import { fetchBookings, type BookingDto } from "@/api";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [items, setItems] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchBookings();
        const upcoming = data.items
          .filter(
            (booking) =>
              booking.status === "confirmed" && new Date(booking.startAt).getTime() >= Date.now(),
          )
          .slice(0, 5);
        if (active) setItems(upcoming);
      } catch (e) {
        if (active) setError((e as Error).message || "Ошибка загрузки уведомлений");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Ближайшие бронирования</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {loading ? (
          <Typography color="text.secondary">Загрузка…</Typography>
        ) : items.length === 0 ? (
          <Typography color="text.secondary">Нет ближайших бронирований</Typography>
        ) : (
          <List dense>
            {items.map((booking) => (
              <ListItem key={booking.id} divider>
                <ListItemText
                  primary={booking.title}
                  secondary={`${formatDate(booking.startAt)} · ${booking.roomCode} — ${booking.roomName}`}
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
}
