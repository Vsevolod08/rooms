import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { fetchSettings, getReadableErrorMessage, updateSetting, type SettingDto } from "@/api";

interface SettingsForm {
  "app.title": string;
  "booking.workdayStart": string;
  "booking.workdayEnd": string;
  "booking.maxDurationHours": string;
  "notifications.email": string;
}

const DEFAULTS: SettingsForm = {
  "app.title": "Room Booking",
  "booking.workdayStart": "09:00",
  "booking.workdayEnd": "18:00",
  "booking.maxDurationHours": "8",
  "notifications.email": "admin@example.com",
};

function toForm(items: SettingDto[]): SettingsForm {
  const values = { ...DEFAULTS };
  for (const item of items) {
    if (item.key in values) values[item.key as keyof SettingsForm] = item.value;
  }
  return values;
}

export function SettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<SettingsForm>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const items = await fetchSettings();
        if (active) setForm(toForm(items));
      } catch (e) {
        if (active) setError(getReadableErrorMessage(e));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  function setField(key: keyof SettingsForm, value: string) {
    setSaved(false);
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setError(null);
    setSaved(false);

    const title = form["app.title"].trim();
    const start = form["booking.workdayStart"];
    const end = form["booking.workdayEnd"];
    const duration = Number(form["booking.maxDurationHours"]);
    const email = form["notifications.email"].trim();

    if (!title) {
      setError("Укажите название приложения.");
      return;
    }
    if (!start || !end) {
      setError("Укажите начало и окончание рабочего дня.");
      return;
    }
    if (start >= end) {
      setError("Окончание рабочего дня должно быть позже начала.");
      return;
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 24) {
      setError("Максимальная длительность должна быть целым числом от 1 до 24.");
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Укажите корректный email для уведомлений.");
      return;
    }

    setSaving(true);
    try {
      const payload: SettingsForm = {
        "app.title": title,
        "booking.workdayStart": start,
        "booking.workdayEnd": end,
        "booking.maxDurationHours": String(duration),
        "notifications.email": email,
      };
      for (const [key, value] of Object.entries(payload)) {
        await updateSetting(key, value);
      }
      setForm(payload);
      setSaved(true);
    } catch (e) {
      setError(getReadableErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ p: 3, display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Настройки приложения
      </Typography>
      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {saved && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Настройки сохранены
        </Alert>
      )}
      <Paper variant="outlined" sx={{ p: 3, maxWidth: 640 }}>
        <Stack spacing={2}>
          <TextField
            label="Название приложения"
            value={form["app.title"]}
            onChange={(e) => setField("app.title", e.target.value)}
            fullWidth
          />
          <TextField
            label="Начало рабочего дня"
            type="time"
            value={form["booking.workdayStart"]}
            onChange={(e) => setField("booking.workdayStart", e.target.value)}
            slotProps={{ htmlInput: { step: 300 } }}
            fullWidth
          />
          <TextField
            label="Окончание рабочего дня"
            type="time"
            value={form["booking.workdayEnd"]}
            onChange={(e) => setField("booking.workdayEnd", e.target.value)}
            slotProps={{ htmlInput: { step: 300 } }}
            fullWidth
          />
          <TextField
            label="Максимальная длительность, ч"
            type="number"
            value={form["booking.maxDurationHours"]}
            onChange={(e) => setField("booking.maxDurationHours", e.target.value)}
            slotProps={{ htmlInput: { min: 1, max: 24 } }}
            fullWidth
          />
          <TextField
            label="Email для уведомлений"
            type="email"
            value={form["notifications.email"]}
            onChange={(e) => setField("notifications.email", e.target.value)}
            fullWidth
          />
          <Box>
            <Button onClick={save} disabled={saving} variant="contained">
              Сохранить
            </Button>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}
