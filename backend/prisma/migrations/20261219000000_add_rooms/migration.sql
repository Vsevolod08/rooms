-- CreateEnum
CREATE TYPE "RoomStatus" AS ENUM ('available', 'booked', 'maintenance');

-- CreateTable
CREATE TABLE "Room" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "equipment" TEXT[] NOT NULL,
    "status" "RoomStatus" NOT NULL DEFAULT 'available',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Room_code_key" ON "Room"("code");

-- Seed initial rooms
INSERT INTO "Room" ("id", "code", "name", "capacity", "equipment", "status", "createdAt", "updatedAt") VALUES
  ('room-201', '201', 'Конференц-зал', 50, ARRAY['projector','microphone','wifi']::TEXT[], 'available', NOW(), NOW()),
  ('room-101', '101', 'Лекционная аудитория', 120, ARRAY['projector','wifi']::TEXT[], 'available', NOW(), NOW()),
  ('room-102', '102', 'Компьютерный класс', 30, ARRAY['computers','projector','board','wifi']::TEXT[], 'booked', NOW(), NOW()),
  ('room-202', '202', 'Семинарская', 25, ARRAY['board','wifi']::TEXT[], 'maintenance', NOW(), NOW());
