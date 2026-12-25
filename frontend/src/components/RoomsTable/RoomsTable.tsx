import { useEffect, useState } from "react";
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
  IconButton,
  MenuItem,
  Paper,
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
  Groups2Outlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import {
  createRoom,
  deleteRoom,
  fetchRooms,
  getReadableErrorMessage,
  updateRoom,
  type RoomDto,
  type RoomInputDto,
  type RoomStatus,
} from "@/api";

const STATUS_LABEL: Record<RoomStatus, string> = {
  available: "Доступна",
  booked: "Забронирована",
  maintenance: "На обслуживании",
};
const STATUS_COLOR: Record<RoomStatus, "success" | "warning" | "default"> = {
  available: "success",
  booked: "warning",
  maintenance: "default",
};
const EQUIP_LABEL: Record<string, string> = {
  projector: "Проектор",
  microphone: "Микрофон",
  wifi: "Wi-Fi",
  computers: "Компьютеры",
  board: "Доска",
};

const EMPTY_FORM: RoomInputDto = {
  code: "",
  name: "",
  capacity: 1,
  equipment: [],
  status: "available",
};

type DialogMode = "view" | "create" | "edit" | "delete" | null;

function normalizeEquipment(value: string): string[] {
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export function RoomsTable() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<RoomDto[]>([]);
  const [mode, setMode] = useState<DialogMode>(null);
  const [selected, setSelected] = useState<RoomDto | null>(null);
  const [form, setForm] = useState<RoomInputDto>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRooms(1);
      setItems(data.items);
    } catch (e) {
      setError(getReadableErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setSelected(null);
    setForm(EMPTY_FORM);
    setActionError(null);
    setMode("create");
  }
  function openView(room: RoomDto) {
    setSelected(room);
    setForm({ code: room.code, name: room.name, capacity: room.capacity, equipment: room.equipment, status: room.status });
    setActionError(null);
    setMode("view");
  }
  function openEdit(room: RoomDto) {
    setSelected(room);
    setForm({ code: room.code, name: room.name, capacity: room.capacity, equipment: room.equipment, status: room.status });
    setActionError(null);
    setMode("edit");
  }
  function openDelete(room: RoomDto) {
    setSelected(room);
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
      if (!form.code.trim()) {
        setActionError("Укажите номер аудитории.");
        return;
      }
      if (!form.name.trim()) {
        setActionError("Укажите название аудитории.");
        return;
      }
      if (!Number.isFinite(form.capacity) || form.capacity < 1) {
        setActionError("Вместимость должна быть числом не меньше 1.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload: RoomInputDto = {
        ...form,
        code: form.code.trim(),
        name: form.name.trim(),
        capacity: Math.trunc(form.capacity),
        equipment: form.equipment.map((item) => item.trim()).filter(Boolean),
      };
      if (mode === "create") {
        await createRoom(payload);
      } else if (mode === "edit" && selected) {
        await updateRoom(selected.id, payload);
      } else if (mode === "delete" && selected) {
        await deleteRoom(selected.id);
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

  if (loading) {
    return (
      <Box sx={{ p: 3, display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }
  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">Не удалось загрузить данные: {error}</Typography>
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>Аудитории</Typography>
        <Button variant="contained" startIcon={<AddOutlined />} onClick={openCreate}>
          Добавить
        </Button>
      </Box>

      <Paper elevation={0} sx={{ borderRadius: 2, overflow: "hidden", border: "1px solid #eef0f3" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={100}>Номер</TableCell>
              <TableCell>Название</TableCell>
              <TableCell width={160} align="right">Вместимость</TableCell>
              <TableCell>Оборудование</TableCell>
              <TableCell width={170}>Статус</TableCell>
              <TableCell width={140} align="center">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ color: "text.secondary" }}>{r.code}</TableCell>
                <TableCell>
                  <Stack spacing={0.5}>
                    <Typography sx={{ fontWeight: 600 }}>{r.name}</Typography>
                  </Stack>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                    <Groups2Outlined fontSize="small" />
                    <span>{r.capacity}</span>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                    {r.equipment.map((k) => (
                      <Chip key={k} label={EQUIP_LABEL[k] ?? k} size="small" variant="outlined" />
                    ))}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Chip
                    label={STATUS_LABEL[r.status]}
                    size="small"
                    color={STATUS_COLOR[r.status]}
                    variant={r.status === "maintenance" ? "outlined" : "filled"}
                  />
                </TableCell>
                <TableCell align="center">
                  <IconButton size="small" title="Просмотр" aria-label={`Просмотр ${r.name}`} onClick={() => openView(r)}>
                    <VisibilityOutlined fontSize="small" />
                  </IconButton>
                  <IconButton size="small" title="Редактировать" aria-label={`Редактировать ${r.name}`} onClick={() => openEdit(r)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" title="Удалить" aria-label={`Удалить ${r.name}`} onClick={() => openDelete(r)}>
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={formOpen} onClose={close} fullWidth maxWidth="sm">
        <DialogTitle>
          {mode === "create" ? "Новая аудитория" : mode === "edit" ? "Редактирование аудитории" : "Карточка аудитории"}
        </DialogTitle>
        <DialogContent sx={{ pt: "8px !important", display: "grid", gap: 2 }}>
          {actionError && <Alert severity="warning">{actionError}</Alert>}
          <TextField
            label="Номер"
            value={form.code}
            onChange={(e) => {
              setForm((f) => ({ ...f, code: e.target.value }));
              setActionError(null);
            }}
            disabled={readOnly}
            required
            fullWidth
          />
          <TextField
            label="Название"
            value={form.name}
            onChange={(e) => {
              setForm((f) => ({ ...f, name: e.target.value }));
              setActionError(null);
            }}
            disabled={readOnly}
            required
            fullWidth
          />
          <TextField
            label="Вместимость"
            type="number"
            value={form.capacity}
            onChange={(e) => {
              const value = e.target.value;
              setForm((f) => ({ ...f, capacity: value === "" ? 0 : Number(value) }));
              setActionError(null);
            }}
            disabled={readOnly}
            required
            fullWidth
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
          />
          <TextField
            label="Оборудование (через запятую)"
            value={form.equipment.join(", ")}
            onChange={(e) => {
              setForm((f) => ({ ...f, equipment: normalizeEquipment(e.target.value) }));
              setActionError(null);
            }}
            disabled={readOnly}
            fullWidth
            helperText="Например: projector, wifi, board"
          />
          <TextField
            label="Статус"
            select
            value={form.status}
            onChange={(e) => {
              setForm((f) => ({ ...f, status: e.target.value as RoomStatus }));
              setActionError(null);
            }}
            disabled={readOnly}
            fullWidth
          >
            <MenuItem value="available">Доступна</MenuItem>
            <MenuItem value="booked">Забронирована</MenuItem>
            <MenuItem value="maintenance">На обслуживании</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={saving}>{readOnly ? "Закрыть" : "Отмена"}</Button>
          {!readOnly && (
            <Button onClick={() => void submit()} variant="contained" disabled={saving}>
              {saving ? "Сохранение..." : "Сохранить"}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Dialog open={mode === "delete"} onClose={close} fullWidth maxWidth="xs">
        <DialogTitle>Удалить аудиторию?</DialogTitle>
        <DialogContent>
          {actionError && <Alert severity="warning" sx={{ mb: 2 }}>{actionError}</Alert>}
          <Typography>
            Аудитория «{selected?.name ?? ""}» будет удалена.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={saving}>Отмена</Button>
          <Button onClick={() => void submit()} color="error" variant="contained" disabled={saving}>
            {saving ? "Удаление..." : "Удалить"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
