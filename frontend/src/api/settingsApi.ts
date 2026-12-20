import { http } from "./http";

export interface SettingDto {
  key: string;
  value: string;
}

export interface SettingsResponseDto {
  items: SettingDto[];
}

export async function fetchSettings(): Promise<SettingDto[]> {
  const { data } = await http.get<SettingsResponseDto>("/settings");
  return data.items;
}

export async function updateSetting(key: string, value: string): Promise<SettingDto> {
  const { data } = await http.put<SettingDto>(`/settings/${encodeURIComponent(key)}`, { value });
  return data;
}
