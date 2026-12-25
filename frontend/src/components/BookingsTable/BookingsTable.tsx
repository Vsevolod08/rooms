import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  AddOutlined,
  DeleteOutlined,
  EditOutlined,
  EventAvailableOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import {
  createBooking,
  deleteBooking,
  fetchBookings,
  fetchRooms,
  getReadableErrorMessage,
  updateBooking,
  type BookingDto,
  type BookingInputDto,
  type BookingStatus,
  type RoomDto,
} from "@/api";

const STATUS_LABEL: Record<BookingStatus, string> = {
  confirmed: "Подтверждено",
  cancelled: "Отменено",
  completed: "Завершено",
};
const STATUS_COLOR: Record<BookingStatus, "success" | "warning" | "default"> = {
  confirmed: "success",
  cancelled: "warning",
  completed: "default",
};

const EMPTY_FORM: BookingInputDto = {
  roomId: "",
  title: "",
  organizer: "",
  startAt: "",
  endAt: "",
  status: "confirmed",
};

type DialogMode = "view" | "create" | "edit" | "delete" | null;

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function toIso(local: string): string {
  return new Date(local).toISOString();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BookingsTable() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<BookingDto[]>([]);
  const [rooms, setRooms] = useState<RoomDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<BookingDto | null>(null);
  const [form, setForm] = useState<BookingInputDto>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, roomData] = await Promise.all([
        fetchBookings({
          status: statusFilter === "all" ? undefined : statusFilter,
          roomId: roomFilter === "all" ? undefined : roomFilter,
        }),
        fetchRooms(1),
      ]);
      setItems(data.items);
      setRooms(roomData.items);
    } catch (e) {
      setError(getReadableErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, roomFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setSelected(null);
    setForm({
      ...EMPTY_FORM,
      roomId: rooms[0]?.id ?? "",
      startAt: toLocalInput(new Date().toISOString()),
    });
    setActionError(null);
    setMode("create");
  }
  function openView(booking: BookingDto) {
    setSelected(booking);
    setForm({
      roomId: booking.roomId,
      title: booking.title,
      organizer: booking.organizer,
      startAt: toLocalInput(booking.startAt),
      endAt: toLocalInput(booking.endAt),
      status: booking.status,
    });
    setActionError(null);
    setMode("view");
  }
  function openEdit(booking: BookingDto) {
    openView(booking);
    setMode("edit");
  }
  function openDelete(booking: BookingDto) {
    setSelected(booking);
    setActionError(null);
    setMode("delete");
  }
  function close() {
    if (saving) return;
    setMode(null);
    setSelected(null);
    setActionError(null);
  }

  async function submit() {
    setActionError(null);

    if (mode === "create" || mode === "edit") {
      if (!form.title.trim()) {
        setActionError("Укажите название мероприятия.");
        return;
      }
      if (!form.organizer.trim()) {
        setActionError("Укажите организатора.");
        return;
      }
      if (!form.roomId) {
        setActionError("Выберите аудиторию.");
        return;
      }
      if (!form.startAt || !form.endAt) {
        setActionError("Укажите время начала и окончания бронирования.");
        return;
      }

      const start = new Date(form.startAt);
      const end = new Date(form.endAt);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        setActionError("Укажите корректные дату и время.");
        return;
      }
      if (end <= start) {
        setActionError("Время окончания должно быть позже времени начала.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload: BookingInputDto = {
        ...form,
        title: form.title.trim(),
        organizer: form.organizer.trim(),
        startAt: form.startAt ? toIso(form.startAt) : "",
        endAt: form.endAt ? toIso(form.endAt) : "",
      };
      if (mode === "create") {
        await createBooking(payload);
      } else if (mode === "edit" && selected) {
        await updateBooking(selected.id, payload);
      } else if (mode === "delete" && selected) {
        await deleteBooking(selected.id);
      }
      close();
      await load();
    } catch (e) {
      setActionError(getReadableErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const formOpen = mode === "create" || mode === "edit" || mode === "view";
  const readOnly = mode === "view";
  const endBeforeStart =
    Boolean(form.startAt && form.endAt) &&
    !Number.isNaN(new Date(form.startAt).getTime()) &&
    !Number.isNaN(new Date(form.endAt).getTime()) &&
    new Date(form.endAt) <= new Date(form.startAt);

  if (loading) {
    return (
      <Box sx={{ p: 3, display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">Не удалось загрузить данные: {error}</Alert>;
  }

  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2, alignItems: "center", flexWrap: "wrap" }} useFlexGap>
        <Typography variant="h6" sx={{ mr: "auto" }}>
          Бронирования
        </Typography>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="booking-status-filter">Статус</InputLabel>
          <Select
            labelId="booking-status-filter"
            label="Статус"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BookingStatus | "all")}
          >
            <MenuItem value="all">Все</MenuItem>
            <MenuItem value="confirmed">Подтверждено</MenuItem>
            <MenuItem value="cancelled">Отменено</MenuItem>
            <MenuItem value="completed">Завершено</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="booking-room-filter">Аудитория</InputLabel>
          <Select
            labelId="booking-room-filter"
            label="Аудитория"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
          >
            <MenuItem value="all">Все</MenuItem>
            {rooms.map((room) => (
              <MenuItem key={room.id} value={room.id}>
                {room.code} — {room.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button variant="contained" startIcon={<AddOutlined />} onClick={openCreate}>
          Добавить
        </Button>
      </Stack>

      <Paper variant="outlined" sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Название</TableCell>
              <TableCell>Аудитория</TableCell>
              <TableCell>Организатор</TableCell>
              <TableCell>Начало</TableCell>
              <TableCell>Окончание</TableCell>
              <TableCell>Статус</TableCell>
              <TableCell align="right">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  Бронирований нет
                </TableCell>
              </TableRow>
            ) : (
              items.map((booking) => (
                <TableRow hover key={booking.id}>
                  <TableCell>{booking.title}</TableCell>
                  <TableCell>
                    {booking.roomCode} — {booking.roomName}
                  </TableCell>
                  <TableCell>{booking.organizer}</TableCell>
                  <TableCell>{formatDate(booking.startAt)}</TableCell>
                  <TableCell>{formatDate(booking.endAt)}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      color={STATUS_COLOR[booking.status]}
                      label={STATUS_LABEL[booking.status]}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      aria-label={`Просмотреть ${booking.title}`}
                      title="Просмотреть"
                      onClick={() => openView(booking)}
                    >
                      <VisibilityOutlined fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label={`Редактировать ${booking.title}`}
                      title="Редактировать"
                      onClick={() => openEdit(booking)}
                    >
                      <EditOutlined fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      aria-label={`Удалить ${booking.title}`}
                      title="Удалить"
                      onClick={() => openDelete(booking)}
                    >
                      <DeleteOutlined fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={formOpen} onClose={close} fullWidth maxWidth="sm">
        <DialogTitle>
          {mode === "create" && "Новое бронирование"}
          {mode === "edit" && "Редактирование бронирования"}
          {mode === "view" && "Бронирование"}
        </DialogTitle>
        <DialogContent>
          {actionError && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Название"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                setActionError(null);
              }}
              disabled={readOnly}
              required
              fullWidth
            />
            <TextField
              label="Организатор"
              value={form.organizer}
              onChange={(e) => {
                setForm({ ...form, organizer: e.target.value });
                setActionError(null);
              }}
              disabled={readOnly}
              required
              fullWidth
            />
            <FormControl fullWidth disabled={readOnly} required>
              <InputLabel id="booking-room-label">Аудитория</InputLabel>
              <Select
                labelId="booking-room-label"
                label="Аудитория"
                value={form.roomId}
                onChange={(e) => {
                  setForm({ ...form, roomId: e.target.value });
                  setActionError(null);
                }}
              >
                {rooms.map((room) => (
                  <MenuItem key={room.id} value={room.id}>
                    {room.code} — {room.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Начало"
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => {
                setForm({ ...form, startAt: e.target.value });
                setActionError(null);
              }}
              disabled={readOnly}
              required
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              label="Окончание"
              type="datetime-local"
              value={form.endAt}
              onChange={(e) => {
                setForm({ ...form, endAt: e.target.value });
                setActionError(null);
              }}
              disabled={readOnly}
              required
              error={endBeforeStart}
              helperText={endBeforeStart ? "Окончание должно быть позже начала." : " "}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.startAt || undefined } }}
              fullWidth
            />
            <FormControl fullWidth disabled={readOnly}>
              <InputLabel id="booking-status-label">Статус</InputLabel>
              <Select
                labelId="booking-status-label"
                label="Статус"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BookingStatus })}
              >
                <MenuItem value="confirmed">Подтверждено</MenuItem>
                <MenuItem value="cancelled">Отменено</MenuItem>
                <MenuItem value="completed">Завершено</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={saving}>
            Отмена
          </Button>
          {!readOnly && (
            <Button onClick={submit} disabled={saving} variant="contained">
              Сохранить
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Dialog open={mode === "delete"} onClose={close} fullWidth maxWidth="xs">
        <DialogTitle>Удалить бронирование?</DialogTitle>
        <DialogContent>
          {actionError && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}
          <Typography>
            Бронирование «{selected?.title}» будет удалено.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={saving}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={saving} color="error" variant="contained">
            Удалить
          </Button>
        </DialogActions>
      </Dialog>

      <Box sx={{ mt: 2, color: "text.secondary" }}>
        <EventAvailableOutlined fontSize="small" sx={{ verticalAlign: "middle", mr: 0.5 }} />
        Всего: {items.length}
      </Box>
    </Box>
  );
}
