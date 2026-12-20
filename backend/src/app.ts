import Fastify, { type FastifyError } from "fastify";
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

export interface BuildAppOptions {
  logger?: boolean;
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
        description: "HTTP-API Р В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р РЏ Р В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’В±Р В Р’В Р РЋРІР‚СћР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р Р†Р вЂљРІвЂћвЂ“ Р В Р Р‹Р В РЎвЂњ Р В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р вЂ°Р В Р’В Р вЂ™Р’В·Р В Р’В Р РЋРІР‚СћР В Р’В Р В РІР‚В Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’ВµР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р РЏР В Р’В Р РЋР’ВР В Р’В Р РЋРІР‚В Р В Р’В Р РЋРІР‚В Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В Р РЏР В Р’В Р РЋР’ВР В Р’В Р РЋРІР‚В.",
      },
      servers: [{ url: "http://localhost" }],
      tags: [
        { name: "Users", description: "Р В Р’В Р РЋРІР‚С”Р В Р’В Р РЋРІР‚вЂќР В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљР’В Р В Р’В Р РЋРІР‚ВР В Р’В Р РЋРІР‚В Р В Р Р‹Р В РЎвЂњ Р В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р вЂ°Р В Р’В Р вЂ™Р’В·Р В Р’В Р РЋРІР‚СћР В Р’В Р В РІР‚В Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’ВµР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р РЏР В Р’В Р РЋР’ВР В Р’В Р РЋРІР‚В" },
        { name: "Rooms", description: "Р В Р’В Р РЋРІР‚С”Р В Р’В Р РЋРІР‚вЂќР В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљР’В Р В Р’В Р РЋРІР‚ВР В Р’В Р РЋРІР‚В Р В Р Р‹Р В РЎвЂњ Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В Р РЏР В Р’В Р РЋР’ВР В Р’В Р РЋРІР‚В" },
        { name: "System", description: "Р В Р’В Р В Р вЂ№Р В Р’В Р вЂ™Р’В»Р В Р Р‹Р РЋРІР‚СљР В Р’В Р вЂ™Р’В¶Р В Р’В Р вЂ™Р’ВµР В Р’В Р вЂ™Р’В±Р В Р’В Р В РІР‚В¦Р В Р Р‹Р Р†Р вЂљРІвЂћвЂ“Р В Р’В Р вЂ™Р’Вµ Р В Р Р‹Р В Р Р‰Р В Р’В Р В РІР‚В¦Р В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚СћР В Р’В Р РЋРІР‚ВР В Р’В Р В РІР‚В¦Р В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р Р†Р вЂљРІвЂћвЂ“" },
      ],
    },
  });

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).type("application/problem+json").send({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail: `Route ${request.method} ${request.url} not found`,
      instance: request.url,
    });
  });

  app.setErrorHandler<FastifyError>((err, req, reply) => {
    const status = typeof err.statusCode === "number" ? err.statusCode : 500;
    const isServer = status >= 500;

    const problem = {
      type: "about:blank",
      title: STATUS_CODES[status] ?? (isServer ? "Internal Server Error" : "Error"),
      status,
      detail: isServer ? "Internal Server Error" : err.message,
      instance: req.url,
      ...(err instanceof ValidationProblem ? { errorsText: err.message } : {}),
    };

    if (isServer) req.log.error({ err, reqId: req.id }, "Unhandled error");
    else req.log.warn({ err, reqId: req.id }, "Handled error");

    reply.code(status).type("application/problem+json").send(problem);
  });

  app.get(
    "/api/health",
    {
      schema: {
        operationId: "getHealth",
        summary: "Р В Р’В Р РЋРЎСџР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚СћР В Р’В Р В РІР‚В Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚СњР В Р’В Р вЂ™Р’В° Р В Р Р‹Р В РЎвЂњР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РЎвЂњР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В Р РЏР В Р’В Р В РІР‚В¦Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В Р РЏ Р В Р Р‹Р В РЎвЂњР В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р В РІР‚В Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РЎвЂњР В Р’В Р вЂ™Р’В°",
        description: "Р В Р’В Р Р†Р вЂљРІвЂћСћР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В·Р В Р’В Р В РІР‚В Р В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљР’В°Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р Р†Р вЂљРЎв„ў ok=true, Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РЎвЂњР В Р’В Р вЂ™Р’В»Р В Р’В Р РЋРІР‚В Р В Р Р‹Р В РЎвЂњР В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р В РІР‚В Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РЎвЂњ Р В Р’В Р РЋРІР‚В Р В Р’В Р вЂ™Р’В±Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’В·Р В Р’В Р вЂ™Р’В° Р В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’В°Р В Р’В Р В РІР‚В¦Р В Р’В Р В РІР‚В¦Р В Р Р‹Р Р†Р вЂљРІвЂћвЂ“Р В Р Р‹Р Р†Р вЂљР’В¦ Р В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РЎвЂњР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р РЋРІР‚СљР В Р’В Р РЋРІР‚вЂќР В Р’В Р В РІР‚В¦Р В Р Р‹Р Р†Р вЂљРІвЂћвЂ“.",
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
        summary: "Р В Р’В Р В Р вЂ№Р В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚ВР В Р Р‹Р В РЎвЂњР В Р’В Р РЋРІР‚СћР В Р’В Р РЋРІР‚Сњ Р В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р вЂ°Р В Р’В Р вЂ™Р’В·Р В Р’В Р РЋРІР‚СћР В Р’В Р В РІР‚В Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’ВµР В Р’В Р вЂ™Р’В»Р В Р’В Р вЂ™Р’ВµР В Р’В Р Р†РІР‚С›РІР‚вЂњ",
        description: "Р В Р’В Р Р†Р вЂљРІвЂћСћР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В·Р В Р’В Р В РІР‚В Р В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљР’В°Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р Р†Р вЂљРЎв„ў Р В Р’В Р В РІР‚В Р В Р Р‹Р В РЎвЂњР В Р’В Р вЂ™Р’ВµР В Р Р‹Р Р†Р вЂљР’В¦ Р В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В»Р В Р Р‹Р В Р вЂ°Р В Р’В Р вЂ™Р’В·Р В Р’В Р РЋРІР‚СћР В Р’В Р В РІР‚В Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’ВµР В Р’В Р вЂ™Р’В»Р В Р’В Р вЂ™Р’ВµР В Р’В Р Р†РІР‚С›РІР‚вЂњ Р В Р’В Р РЋРІР‚ВР В Р’В Р вЂ™Р’В· Р В Р’В Р вЂ™Р’В±Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’В·Р В Р Р‹Р Р†Р вЂљРІвЂћвЂ“ Р В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’В°Р В Р’В Р В РІР‚В¦Р В Р’В Р В РІР‚В¦Р В Р Р‹Р Р†Р вЂљРІвЂћвЂ“Р В Р Р‹Р Р†Р вЂљР’В¦.",
        tags: ["Users"],
        response: { 200: T.Array(User), 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async () => {
      return app.prisma.user.findMany({ select: { id: true, email: true } });
    },
  );

  app.get(
    "/api/rooms",
    {
      schema: {
        operationId: "listRooms",
        summary: "Р В Р’В Р В Р вЂ№Р В Р’В Р РЋРІР‚вЂќР В Р’В Р РЋРІР‚ВР В Р Р‹Р В РЎвЂњР В Р’В Р РЋРІР‚СћР В Р’В Р РЋРІР‚Сњ Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р’В Р Р†РІР‚С›РІР‚вЂњ",
        description: "Р В Р’В Р Р†Р вЂљРІвЂћСћР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В·Р В Р’В Р В РІР‚В Р В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљР’В°Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р Р†Р вЂљРЎв„ў Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р’В Р РЋРІР‚В. Р В Р’В Р РЋРЎСџР В Р’В Р РЋРІР‚СћР В Р’В Р СћРІР‚ВР В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’В¶Р В Р’В Р РЋРІР‚ВР В Р’В Р В РІР‚В Р В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р Р†Р вЂљРЎв„ў Р В Р’В Р РЋРІР‚вЂќР В Р’В Р вЂ™Р’В°Р В Р’В Р РЋРІР‚вЂњР В Р’В Р РЋРІР‚ВР В Р’В Р В РІР‚В¦Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљР’В Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РІР‚в„– Р В Р Р‹Р Р†Р вЂљР Р‹Р В Р’В Р вЂ™Р’ВµР В Р Р‹Р В РІР‚С™Р В Р’В Р вЂ™Р’ВµР В Р’В Р вЂ™Р’В· page.",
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
        summary: "Р В Р’В Р В Р вЂ№Р В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В·Р В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’В°Р В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р В Р вЂ° Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РІР‚в„–",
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
      const existing = await app.prisma.room.findUnique({ where: { code: req.body.code }, select: { id: true } });
      if (existing) {
        return reply.code(409).type("application/problem+json").send({
          type: "about:blank",
          title: "Conflict",
          status: 409,
          detail: `Room with code '${req.body.code}' already exists`,
          instance: req.url,
        });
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
        summary: "Р В Р’В Р РЋРЎСџР В Р’В Р РЋРІР‚СћР В Р’В Р вЂ™Р’В»Р В Р Р‹Р РЋРІР‚СљР В Р Р‹Р Р†Р вЂљР Р‹Р В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р В Р вЂ° Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РІР‚в„–",
        tags: ["Rooms"],
        params: RoomParams,
        response: { 200: Room, 404: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req, reply) => {
      const room = await app.prisma.room.findUnique({ where: { id: req.params.id }, select: ROOM_SELECT });
      if (!room) {
        return reply.code(404).type("application/problem+json").send({
          type: "about:blank",
          title: "Not Found",
          status: 404,
          detail: `Room '${req.params.id}' not found`,
          instance: req.url,
        });
      }
      return room;
    },
  );

  app.put(
    "/api/rooms/:id",
    {
      schema: {
        operationId: "updateRoom",
        summary: "Р В Р’В Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В±Р В Р’В Р В РІР‚В¦Р В Р’В Р РЋРІР‚СћР В Р’В Р В РІР‚В Р В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р В Р вЂ° Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РІР‚в„–",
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
      const current = await app.prisma.room.findUnique({ where: { id: req.params.id }, select: { id: true } });
      if (!current) {
        return reply.code(404).type("application/problem+json").send({
          type: "about:blank",
          title: "Not Found",
          status: 404,
          detail: `Room '${req.params.id}' not found`,
          instance: req.url,
        });
      }
      const conflict = await app.prisma.room.findFirst({
        where: { code: req.body.code, NOT: { id: req.params.id } },
        select: { id: true },
      });
      if (conflict) {
        return reply.code(409).type("application/problem+json").send({
          type: "about:blank",
          title: "Conflict",
          status: 409,
          detail: `Room with code '${req.body.code}' already exists`,
          instance: req.url,
        });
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
        summary: "Р В Р’В Р В РІвЂљВ¬Р В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’В»Р В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р Р‹Р В Р вЂ° Р В Р’В Р вЂ™Р’В°Р В Р Р‹Р РЋРІР‚СљР В Р’В Р СћРІР‚ВР В Р’В Р РЋРІР‚ВР В Р Р‹Р Р†Р вЂљРЎв„ўР В Р’В Р РЋРІР‚СћР В Р Р‹Р В РІР‚С™Р В Р’В Р РЋРІР‚ВР В Р Р‹Р В РІР‚в„–",
        tags: ["Rooms"],
        params: RoomParams,
        response: { 204: T.Null({ description: "Р В Р’В Р В РІвЂљВ¬Р В Р’В Р СћРІР‚ВР В Р’В Р вЂ™Р’В°Р В Р’В Р вЂ™Р’В»Р В Р’В Р вЂ™Р’ВµР В Р’В Р В РІР‚В¦Р В Р’В Р РЋРІР‚Сћ" }), 404: ProblemDetails, 500: ProblemDetails, 429: ProblemDetails },
      },
    },
    async (req, reply) => {
      const current = await app.prisma.room.findUnique({ where: { id: req.params.id }, select: { id: true } });
      if (!current) {
        return reply.code(404).type("application/problem+json").send({
          type: "about:blank",
          title: "Not Found",
          status: 404,
          detail: `Room '${req.params.id}' not found`,
          instance: req.url,
        });
      }
      await app.prisma.room.delete({ where: { id: req.params.id } });
      return reply.code(204).send(null);
    },
  );

  app.get(
    "/openapi.json",
    {
      schema: { hide: true },
      config: { rateLimit: false },
    },
    async (_req, reply) => {
      reply.type("application/json");
      return app.swagger({ yaml: false });
    },
  );

  app.get(
    "/openapi.yaml",
    {
      schema: { hide: true },
      config: { rateLimit: false },
    },
    async (_req, reply) => {
      reply.type("application/yaml");
      return app.swagger({ yaml: true });
    },
  );

  return app;
}
