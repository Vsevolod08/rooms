import { http } from "./http";

export interface ProfileDto {
  name: string;
  email: string;
  avatarUrl: string;
}

export async function fetchProfile(): Promise<ProfileDto> {
  const { data } = await http.get<ProfileDto>("/profile");
  return data;
}

export async function updateProfile(payload: ProfileDto): Promise<ProfileDto> {
  const { data } = await http.put<ProfileDto>("/profile", payload);
  return data;
}
