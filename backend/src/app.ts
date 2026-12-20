import Fastify, { type FastifyError, type FastifyReply } from "fastify";
import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import { STATUS_CODES } from "node:http";
import { Type as T } from "@sinclair/typebox";
import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import {
  ValidationProblem,
  ProblemDetails,
  User,
  Health,
  Room,
  RoomBody,
  RoomListResponse,
  RoomParams,
  RoomQuery,
  Booking,
  BookingBody,
  BookingListResponse,
  BookingParams,
  BookingQuery,
  BookingStatus,
  Setting,
  SettingBody,
  SettingListResponse,
  SettingParams,
  Profile,
  ProfileBody,
} from "./types.js";
import prismaPlugin from "./plugins/prisma.js";

const ROOM_SELECT = {
  id: true,
  code: true,
  name: true,
  capacity: true,
  equipment: true,
  status: true,
} as const;

const BOOKING_SELECT = {
  id: true,
  title: true,
  organizer: true,
  startAt: true,
  endAt: true,
  status: true,
  room: { select: { id: true, code: true, name: true } },
} as const;

const PROFILE_KEYS = ["profile.name", "profile.email", "profile.avatarUrl"] as const;
const PROFILE_DEFAULTS: Record<string, string> = {
  "profile.name": "Гость",
  "profile.email": "",
  "profile.avatarUrl": "",
};

type BookingRow = {
  id: string;
  title: string;
  organizer: string;
  startAt: Date | string;
  endAt: Date | string;
  status: BookingStatus;
  room: { id: string; code: string; name: string };
};

export interface BuildAppOptions {
  logger?: boolean;
}

function problem(reply: FastifyReply, status: number, detail: string, title?: string) {
  return reply
    .code(status)
    .type("application/problem+json")
    .send({
      type: "about:blank",
      title: title ?? STATUS_CODES[status] ?? "Error",
      status,
      detail,
      instance: reply.request.url,
    });
}

function parseDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    roomId: row.room.id,
    roomCode: row.room.code,
    roomName: row.room.name,
    title: row.title,
    organizer: row.organizer,
    startAt: toIso(row.startAt),
    endAt: toIso(row.endAt),
    status: row.status,
  };
}

export async function buildApp({ logger = true }: BuildAppOptions = {}) {
  const app = Fastify({
    logger,
    trustProxy: true,
    schemaErrorFormatter(errors, dataVar) {
      const msg =
        errors
          .map((e) => e.message)
          .filter(Boolean)
          .join("; ") || "Validation failed";
      return new ValidationProblem(msg, errors, dataVar);
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  await app.register(helmet);

  await app.register(cors, {
    origin: [
      "http://localhost:5173",
      "http://localhost",
      "http://127.0.0.1",
      "https://vsevolod08.github.io",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });

  await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });

  await app.register(prismaPlugin);

  await app.register(swagger, {
    openapi: {
      openapi: "3.1.0",
      info: {
        title: "Rooms API",
        version: "1.0.0",
        description: "HTTP API для каталога аудиторий, бронирований и настроек приложения.",
      },
      servers: [{ url: "http://localhost" }],
      tags: [
        { name: "Users", description: "Пользователи системы." },
        { name: "Rooms", description: "Каталог аудиторий и полный CRUD." },
        { name: "Bookings", description: "Управление бронированием аудиторий." },
        { name: "Settings", description: "Настройки приложения и профиль." },
        { name: "System", description: "Проверки работоспособности и документация." },
      ],
    },
  });

  app.setNotFoundHandler((request, reply) => {
    problem(reply, 404, `Route ${request.method} ${request.url} not found`, "Not Found");
  });

  app.setErrorHandler<FastifyError>((err, req, reply) => {
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    const isServer = status >= 500;

    const response = {
      type: "about:blank",
      title: STATUS_CODES[status] ?? (isServer ? "Internal Server Error" : "Error"),
      status,
      detail: isServer ? "Internal Server Error" : err.message,
      instance: req.url,
      ...(err instanceof ValidationProblem ? { errorsText: err.message } : {}),
    };

    if (isServer) req.log.error({ err, reqId: req.id }, "Unhandled error");
    else req.log.warn({ err, reqId: req.id }, "Handled error");

    reply.code(status).type("application/problem+json").send(response);
  });

  app.get(
    "/api/health",
    {
      schema: {
        operationId: "getHealth",
        summary: "Проверка работоспособности",
        description: "Проверяет соединение с базой данных и возвращает ok=true.",
        tags: ["System"],
        response: { 200: Health, 503: ProblemDetails, 429: ProblemDetails, 500: ProblemDetails },
      },
    },
    async (_req, reply) => {
      try {
        await app.prisma.$queryRaw`SELECT 1`;
        return { ok: true } as const;
      } catch (err) {
        app.log.error({ err }, "Health check failed: DB unreachable");
        return reply.code(503).type("application/problem+json").send({
          type: "https://example.com/problems/dependency-unavailable",
          title: "Service Unavailable",
          status: 503,
          detail: "Database ping failed",
          instance: "/api/health",
        });
      }
    },
  );

  app.get(
    "/api/users",
    {
      schema: {
        operationId: "listUsers",
        summary: "Список пользователей",
        description: "Возвращает пользователей из Postgres только с полями id и email.",
        tags: ["Users"],
        response: { 200: T.Array(User), 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async () => {
      return app.prisma.user.findMany({ select: { id: true, email: true } });
    },
  );

  // ---------- Каталог аудиторий ----------

  app.get(
    "/api/rooms",
    {
      schema: {
        operationId: "listRooms",
        summary: "Список аудиторий",
        description: "Возвращает аудитории с пагинацией через параметр page.",
        tags: ["Rooms"],
        querystring: RoomQuery,
        response: { 200: RoomListResponse, 400: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req) => {
      const page = req.query.page ?? 1;
      const pageSize = 50;
      const [items, total] = await Promise.all([
        app.prisma.room.findMany({
          select: ROOM_SELECT,
          orderBy: { code: "asc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        app.prisma.room.count(),
      ]);
      return { items, page, total };
    },
  );

  app.post(
    "/api/rooms",
    {
      schema: {
        operationId: "createRoom",
        summary: "Создать аудиторию",
        tags: ["Rooms"],
        body: RoomBody,
        response: {
          201: Room,
          400: ProblemDetails,
          409: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const existing = await app.prisma.room.findUnique({
        where: { code: req.body.code },
        select: { id: true },
      });
      if (existing) {
        return problem(reply, 409, `Room with code '${req.body.code}' already exists`, "Conflict");
      }
      const room = await app.prisma.room.create({
        data: {
          code: req.body.code,
          name: req.body.name,
          capacity: req.body.capacity,
          equipment: req.body.equipment,
          status: req.body.status ?? "available",
        },
        select: ROOM_SELECT,
      });
      return reply.code(201).send(room);
    },
  );

  app.get(
    "/api/rooms/:id",
    {
      schema: {
        operationId: "getRoom",
        summary: "Получить аудиторию",
        tags: ["Rooms"],
        params: RoomParams,
        response: { 200: Room, 404: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req, reply) => {
      const room = await app.prisma.room.findUnique({
        where: { id: req.params.id },
        select: ROOM_SELECT,
      });
      if (!room) {
        return problem(reply, 404, `Room '${req.params.id}' not found`, "Not Found");
      }
      return room;
    },
  );

  app.put(
    "/api/rooms/:id",
    {
      schema: {
        operationId: "updateRoom",
        summary: "Обновить аудиторию",
        tags: ["Rooms"],
        params: RoomParams,
        body: RoomBody,
        response: {
          200: Room,
          400: ProblemDetails,
          404: ProblemDetails,
          409: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const current = await app.prisma.room.findUnique({
        where: { id: req.params.id },
        select: { id: true },
      });
      if (!current) {
        return problem(reply, 404, `Room '${req.params.id}' not found`, "Not Found");
      }
      const conflict = await app.prisma.room.findFirst({
        where: { code: req.body.code, NOT: { id: req.params.id } },
        select: { id: true },
      });
      if (conflict) {
        return problem(reply, 409, `Room with code '${req.body.code}' already exists`, "Conflict");
      }
      const room = await app.prisma.room.update({
        where: { id: req.params.id },
        data: {
          code: req.body.code,
          name: req.body.name,
          capacity: req.body.capacity,
          equipment: req.body.equipment,
          status: req.body.status ?? "available",
        },
        select: ROOM_SELECT,
      });
      return room;
    },
  );

  app.delete(
    "/api/rooms/:id",
    {
      schema: {
        operationId: "deleteRoom",
        summary: "Удалить аудиторию",
        tags: ["Rooms"],
        params: RoomParams,
        response: {
          204: T.Null({ description: "Аудитория удалена" }),
          404: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const current = await app.prisma.room.findUnique({
        where: { id: req.params.id },
        select: { id: true },
      });
      if (!current) {
        return problem(reply, 404, `Room '${req.params.id}' not found`, "Not Found");
      }
      await app.prisma.room.delete({ where: { id: req.params.id } });
      return reply.code(204).send(null);
    },
  );

  // ---------- Управление бронированием ----------

  app.get(
    "/api/bookings",
    {
      schema: {
        operationId: "listBookings",
        summary: "Список бронирований",
        description: "Поддерживает фильтры roomId, status, from и to.",
        tags: ["Bookings"],
        querystring: BookingQuery,
        response: {
          200: BookingListResponse,
          400: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const { roomId, status, from, to } = req.query;
      const fromDate = from ? parseDate(from) : null;
      const toDate = to ? parseDate(to) : null;
      if ((from && !fromDate) || (to && !toDate)) {
        return problem(reply, 400, "from and to must be valid dates");
      }

      const where: {
        roomId?: string;
        status?: BookingStatus;
        startAt?: { gte?: Date; lte?: Date };
      } = {};
      if (roomId) where.roomId = roomId;
      if (status) where.status = status;
      if (fromDate || toDate) {
        where.startAt = { ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) };
      }

      const [rows, total] = await Promise.all([
        app.prisma.booking.findMany({
          where,
          select: BOOKING_SELECT,
          orderBy: { startAt: "asc" },
        }),
        app.prisma.booking.count({ where }),
      ]);
      return { items: rows.map((row) => toBooking(row as BookingRow)), total };
    },
  );

  app.post(
    "/api/bookings",
    {
      schema: {
        operationId: "createBooking",
        summary: "Создать бронирование",
        description: "Проверяет существование аудитории и отсутствие пересечения с активными бронями.",
        tags: ["Bookings"],
        body: BookingBody,
        response: {
          201: Booking,
          400: ProblemDetails,
          404: ProblemDetails,
          409: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const start = parseDate(req.body.startAt);
      const end = parseDate(req.body.endAt);
      if (!start || !end || end <= start) {
        return problem(reply, 400, "endAt must be later than startAt");
      }

      const room = await app.prisma.room.findUnique({
        where: { id: req.body.roomId },
        select: { id: true },
      });
      if (!room) {
        return problem(reply, 404, `Room '${req.body.roomId}' not found`, "Not Found");
      }

      const overlap = await app.prisma.booking.findFirst({
        where: {
          roomId: req.body.roomId,
          status: { not: "cancelled" },
          startAt: { lt: end },
          endAt: { gt: start },
        },
        select: { id: true },
      });
      if (overlap) {
        return problem(reply, 409, "Room is already booked for this period", "Conflict");
      }

      const booking = await app.prisma.booking.create({
        data: {
          roomId: req.body.roomId,
          title: req.body.title,
          organizer: req.body.organizer,
          startAt: start,
          endAt: end,
          status: req.body.status ?? "confirmed",
        },
        select: BOOKING_SELECT,
      });
      return reply.code(201).send(toBooking(booking as BookingRow));
    },
  );

  app.get(
    "/api/bookings/:id",
    {
      schema: {
        operationId: "getBooking",
        summary: "Получить бронирование",
        tags: ["Bookings"],
        params: BookingParams,
        response: { 200: Booking, 404: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req, reply) => {
      const booking = await app.prisma.booking.findUnique({
        where: { id: req.params.id },
        select: BOOKING_SELECT,
      });
      if (!booking) {
        return problem(reply, 404, `Booking '${req.params.id}' not found`, "Not Found");
      }
      return toBooking(booking as BookingRow);
    },
  );

  app.put(
    "/api/bookings/:id",
    {
      schema: {
        operationId: "updateBooking",
        summary: "Обновить бронирование",
        tags: ["Bookings"],
        params: BookingParams,
        body: BookingBody,
        response: {
          200: Booking,
          400: ProblemDetails,
          404: ProblemDetails,
          409: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const current = await app.prisma.booking.findUnique({
        where: { id: req.params.id },
        select: { id: true },
      });
      if (!current) {
        return problem(reply, 404, `Booking '${req.params.id}' not found`, "Not Found");
      }

      const start = parseDate(req.body.startAt);
      const end = parseDate(req.body.endAt);
      if (!start || !end || end <= start) {
        return problem(reply, 400, "endAt must be later than startAt");
      }

      const room = await app.prisma.room.findUnique({
        where: { id: req.body.roomId },
        select: { id: true },
      });
      if (!room) {
        return problem(reply, 404, `Room '${req.body.roomId}' not found`, "Not Found");
      }

      const overlap = await app.prisma.booking.findFirst({
        where: {
          roomId: req.body.roomId,
          status: { not: "cancelled" },
          startAt: { lt: end },
          endAt: { gt: start },
          NOT: { id: req.params.id },
        },
        select: { id: true },
      });
      if (overlap) {
        return problem(reply, 409, "Room is already booked for this period", "Conflict");
      }

      const booking = await app.prisma.booking.update({
        where: { id: req.params.id },
        data: {
          roomId: req.body.roomId,
          title: req.body.title,
          organizer: req.body.organizer,
          startAt: start,
          endAt: end,
          status: req.body.status ?? "confirmed",
        },
        select: BOOKING_SELECT,
      });
      return toBooking(booking as BookingRow);
    },
  );

  app.delete(
    "/api/bookings/:id",
    {
      schema: {
        operationId: "deleteBooking",
        summary: "Удалить бронирование",
        tags: ["Bookings"],
        params: BookingParams,
        response: {
          204: T.Null({ description: "Бронирование удалено" }),
          404: ProblemDetails,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async (req, reply) => {
      const current = await app.prisma.booking.findUnique({
        where: { id: req.params.id },
        select: { id: true },
      });
      if (!current) {
        return problem(reply, 404, `Booking '${req.params.id}' not found`, "Not Found");
      }
      await app.prisma.booking.delete({ where: { id: req.params.id } });
      return reply.code(204).send(null);
    },
  );

  // ---------- Настройки и профиль ----------

  app.get(
    "/api/settings",
    {
      schema: {
        operationId: "listSettings",
        summary: "Список настроек",
        tags: ["Settings"],
        response: {
          200: SettingListResponse,
          500: ProblemDetails,
          429: ProblemDetails,
        },
      },
    },
    async () => {
      const items = await app.prisma.setting.findMany({
        select: { key: true, value: true },
        orderBy: { key: "asc" },
      });
      return { items };
    },
  );

  app.put(
    "/api/settings/:key",
    {
      schema: {
        operationId: "updateSetting",
        summary: "Изменить настройку",
        tags: ["Settings"],
        params: SettingParams,
        body: SettingBody,
        response: { 200: Setting, 400: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req) => {
      return app.prisma.setting.upsert({
        where: { key: req.params.key },
        create: { key: req.params.key, value: req.body.value },
        update: { value: req.body.value },
        select: { key: true, value: true },
      });
    },
  );

  async function readProfile(): Promise<Profile> {
    const rows = await app.prisma.setting.findMany({
      where: { key: { in: [...PROFILE_KEYS] } },
      select: { key: true, value: true },
    });
    const values: Record<string, string> = { ...PROFILE_DEFAULTS };
    for (const row of rows) values[row.key] = row.value;
    return {
      name: values["profile.name"] ?? "Гость",
      email: values["profile.email"] ?? "",
      avatarUrl: values["profile.avatarUrl"] ?? "",
    };
  }

  app.get(
    "/api/profile",
    {
      schema: {
        operationId: "getProfile",
        summary: "Профиль пользователя",
        tags: ["Settings"],
        response: { 200: Profile, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async () => readProfile(),
  );

  app.put(
    "/api/profile",
    {
      schema: {
        operationId: "updateProfile",
        summary: "Обновить профиль пользователя",
        tags: ["Settings"],
        body: ProfileBody,
        response: { 200: Profile, 400: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req) => {
      const entries: Array<[string, string]> = [
        ["profile.name", req.body.name],
        ["profile.email", req.body.email],
        ["profile.avatarUrl", req.body.avatarUrl],
      ];
      for (const [key, value] of entries) {
        await app.prisma.setting.upsert({
          where: { key },
          create: { key, value },
          update: { value },
          select: { key: true, value: true },
        });
      }
      return {
        name: req.body.name,
        email: req.body.email,
        avatarUrl: req.body.avatarUrl,
      };
    },
  );

  // ---------- Документация ----------

  app.get(
    "/openapi.json",
    { schema: { hide: true }, config: { rateLimit: false } },
    async (_req, reply) => {
      reply.type("application/json");
      return app.swagger({ yaml: false });
    },
  );

  app.get(
    "/openapi.yaml",
    { schema: { hide: true }, config: { rateLimit: false } },
    async (_req, reply) => {
      reply.type("application/yaml");
      return app.swagger({ yaml: true });
    },
  );

  return app;
}
