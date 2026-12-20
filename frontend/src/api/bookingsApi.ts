import { http } from "./http";

export type BookingStatus = "confirmed" | "cancelled" | "completed";

export interface BookingDto {
  id: string;
  roomId: string;
  roomCode: string;
  roomName: string;
  title: string;
  organizer: string;
  startAt: string;
  endAt: string;
  status: BookingStatus;
}

export interface BookingsResponseDto {
  items: BookingDto[];
  total: number;
}

export interface BookingInputDto {
  roomId: string;
  title: string;
  organizer: string;
  startAt: string;
  endAt: string;
  status: BookingStatus;
}

export interface BookingQueryDto {
  roomId?: string;
  status?: BookingStatus;
  from?: string;
  to?: string;
}

export async function fetchBookings(query: BookingQueryDto = {}): Promise<BookingsResponseDto> {
  const { data } = await http.get<BookingsResponseDto>("/bookings", { params: query });
  return data;
}

export async function createBooking(payload: BookingInputDto): Promise<BookingDto> {
  const { data } = await http.post<BookingDto>("/bookings", payload);
  return data;
}

export async function updateBooking(id: string, payload: BookingInputDto): Promise<BookingDto> {
  const { data } = await http.put<BookingDto>(`/bookings/${id}`, payload);
  return data;
}

export async function deleteBooking(id: string): Promise<void> {
  await http.delete(`/bookings/${id}`);
}
