import type { FastifyError, FastifySchemaValidationError } from "fastify";
import type { SchemaErrorDataVar } from "fastify/types/schema.js";
import { Type as T, type Static } from "@sinclair/typebox";

// Типы ошибок ответов — общие для OpenAPI и для валидации ответов.

export class ValidationProblem extends Error implements FastifyError {
  public readonly name = "ValidationError";
  public readonly code = "FST_ERR_VALIDATION";
  public readonly statusCode = 400;
  public readonly validation: FastifySchemaValidationError[];
  public readonly validationContext: SchemaErrorDataVar;

  constructor(
    message: string,
    errs: FastifySchemaValidationError[],
    ctx: SchemaErrorDataVar,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.validation = errs;
    this.validationContext = ctx;
  }
}

export const ProblemDetails = T.Object(
  {
    type: T.String({ description: "URI типа проблемы (по умолчанию about:blank)" }),
    title: T.String({ description: "Короткое человекочитаемое название проблемы" }),
    status: T.Integer({ minimum: 100, maximum: 599, description: "HTTP-статус" }),
    detail: T.Optional(T.String({ description: "Подробности конкретного случая" })),
    instance: T.Optional(T.String({ description: "URI запроса, где произошла ошибка" })),
    errorsText: T.Optional(T.String({ description: "Текст ошибок валидации Fastify" })),
  },
  { additionalProperties: true },
);
export type ProblemDetails = Static<typeof ProblemDetails>;

export const User = T.Object({
  id: T.String({ description: "Уникальный идентификатор пользователя" }),
  email: T.String({ format: "email", description: "Email пользователя" }),
});
export type User = Static<typeof User>;

export const Health = T.Object({
  ok: T.Boolean({ description: "Состояние сервиса" }),
});
export type Health = Static<typeof Health>;

export const RoomStatus = T.Union([
  T.Literal("available"),
  T.Literal("booked"),
  T.Literal("maintenance"),
]);
export type RoomStatus = Static<typeof RoomStatus>;

export const Room = T.Object({
  id: T.String(),
  code: T.String(),
  name: T.String(),
  capacity: T.Integer({ minimum: 1 }),
  equipment: T.Array(T.String()),
  status: RoomStatus,
});
export type Room = Static<typeof Room>;

export const RoomListResponse = T.Object({
  items: T.Array(Room),
  page: T.Integer({ minimum: 1 }),
  total: T.Integer({ minimum: 0 }),
});
export type RoomListResponse = Static<typeof RoomListResponse>;

export const RoomBody = T.Object({
  code: T.String({ minLength: 1, maxLength: 32 }),
  name: T.String({ minLength: 1, maxLength: 120 }),
  capacity: T.Integer({ minimum: 1, maximum: 1000 }),
  equipment: T.Array(T.String({ minLength: 1, maxLength: 40 }), { default: [] }),
  status: T.Optional(RoomStatus),
});
export type RoomBody = Static<typeof RoomBody>;

export const RoomParams = T.Object({
  id: T.String({ minLength: 1 }),
});
export type RoomParams = Static<typeof RoomParams>;

export const RoomQuery = T.Object({
  page: T.Optional(T.Integer({ minimum: 1 })),
});
export type RoomQuery = Static<typeof RoomQuery>;

export const BookingStatus = T.Union([
  T.Literal("confirmed"),
  T.Literal("cancelled"),
  T.Literal("completed"),
]);
export type BookingStatus = Static<typeof BookingStatus>;

export const Booking = T.Object({
  id: T.String(),
  roomId: T.String(),
  roomCode: T.String(),
  roomName: T.String(),
  title: T.String(),
  organizer: T.String(),
  startAt: T.String({ description: "ISO 8601" }),
  endAt: T.String({ description: "ISO 8601" }),
  status: BookingStatus,
});
export type Booking = Static<typeof Booking>;

export const BookingBody = T.Object({
  roomId: T.String({ minLength: 1 }),
  title: T.String({ minLength: 1, maxLength: 120 }),
  organizer: T.String({ minLength: 1, maxLength: 120 }),
  startAt: T.String({ minLength: 1 }),
  endAt: T.String({ minLength: 1 }),
  status: T.Optional(BookingStatus),
});
export type BookingBody = Static<typeof BookingBody>;

export const BookingParams = T.Object({
  id: T.String({ minLength: 1 }),
});
export type BookingParams = Static<typeof BookingParams>;

export const BookingQuery = T.Object({
  roomId: T.Optional(T.String({ minLength: 1 })),
  status: T.Optional(BookingStatus),
  from: T.Optional(T.String({ minLength: 1 })),
  to: T.Optional(T.String({ minLength: 1 })),
});
export type BookingQuery = Static<typeof BookingQuery>;

export const BookingListResponse = T.Object({
  items: T.Array(Booking),
  total: T.Integer({ minimum: 0 }),
});
export type BookingListResponse = Static<typeof BookingListResponse>;

export const Setting = T.Object({
  key: T.String(),
  value: T.String(),
});
export type Setting = Static<typeof Setting>;

export const SettingListResponse = T.Object({
  items: T.Array(Setting),
});
export type SettingListResponse = Static<typeof SettingListResponse>;

export const SettingParams = T.Object({
  key: T.String({ minLength: 1 }),
});
export type SettingParams = Static<typeof SettingParams>;

export const SettingBody = T.Object({
  value: T.String({ minLength: 1, maxLength: 2000 }),
});
export type SettingBody = Static<typeof SettingBody>;

export const Profile = T.Object({
  name: T.String(),
  email: T.String(),
  avatarUrl: T.String(),
});
export type Profile = Static<typeof Profile>;

export const ProfileBody = T.Object({
  name: T.String({ minLength: 1, maxLength: 120 }),
  email: T.String({ minLength: 1, maxLength: 120, format: "email" }),
  avatarUrl: T.String({ maxLength: 2000 }),
});
export type ProfileBody = Static<typeof ProfileBody>;
