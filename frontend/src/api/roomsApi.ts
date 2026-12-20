import { http } from "./http";

export type RoomStatus = "available" | "booked" | "maintenance";

export interface RoomDto {
  id: string;
  code: string;
  name: string;
  capacity: number;
  equipment: string[];
  status: RoomStatus;
}

export interface RoomsResponseDto {
  items: RoomDto[];
  page: number;
  total: number;
}

export type RoomInputDto = {
  code: string;
  name: string;
  capacity: number;
  equipment: string[];
  status: RoomStatus;
};

export async function fetchRooms(page = 1): Promise<RoomsResponseDto> {
  const { data } = await http.get<RoomsResponseDto>("/rooms", { params: { page } });
  return data;
}

export async function createRoom(payload: RoomInputDto): Promise<RoomDto> {
  const { data } = await http.post<RoomDto>("/rooms", payload);
  return data;
}

export async function updateRoom(id: string, payload: RoomInputDto): Promise<RoomDto> {
  const { data } = await http.put<RoomDto>(`/rooms/${id}`, payload);
  return data;
}

export async function deleteRoom(id: string): Promise<void> {
  await http.delete(`/rooms/${id}`);
}
