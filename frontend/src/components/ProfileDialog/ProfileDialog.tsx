import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from "@mui/material";
import { fetchProfile, updateProfile, type ProfileDto } from "@/api";
import { useAuth } from "@/context/auth";

const EMPTY_PROFILE: ProfileDto = { name: "", email: "", avatarUrl: "" };

export function ProfileDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { signIn } = useAuth();
  const [form, setForm] = useState<ProfileDto>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const profile = await fetchProfile();
        if (active) setForm(profile);
      } catch (e) {
        if (active) setError((e as Error).message || "Ошибка загрузки профиля");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [open]);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const profile = await updateProfile(form);
      await signIn({ name: profile.name, avatarUrl: profile.avatarUrl });
      onClose();
    } catch (e) {
      setError((e as Error).message || "Не удалось сохранить профиль");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Профиль пользователя</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {loading ? (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Имя" value="" disabled fullWidth />
            <TextField label="Email" value="" disabled fullWidth />
            <TextField label="URL аватара" value="" disabled fullWidth />
          </Stack>
        ) : (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Имя"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              fullWidth
            />
            <TextField
              label="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              fullWidth
            />
            <TextField
              label="URL аватара"
              value={form.avatarUrl}
              onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
              fullWidth
            />
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Отмена
        </Button>
        <Button onClick={save} disabled={saving || loading} variant="contained">
          Сохранить
        </Button>
      </DialogActions>
    </Dialog>
  );
}
