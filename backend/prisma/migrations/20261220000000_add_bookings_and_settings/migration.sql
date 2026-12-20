-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('confirmed', 'cancelled', 'completed');

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'confirmed',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "Booking_roomId_idx" ON "Booking"("roomId");

-- CreateIndex
CREATE INDEX "Booking_startAt_idx" ON "Booking"("startAt");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed bookings
INSERT INTO "Booking" ("id", "roomId", "title", "organizer", "startAt", "endAt", "status", "createdAt", "updatedAt") VALUES
  ('booking-1', 'room-201', 'Планирование квартала', 'Мария Петрова', CURRENT_DATE + INTERVAL '1 day 10:00:00', CURRENT_DATE + INTERVAL '1 day 11:00:00', 'confirmed', NOW(), NOW()),
  ('booking-2', 'room-201', 'Созвон с командой', 'Иван Сидоров', CURRENT_DATE + INTERVAL '1 day 14:00:00', CURRENT_DATE + INTERVAL '1 day 15:00:00', 'confirmed', NOW(), NOW()),
  ('booking-3', 'room-101', 'Лекция по архитектуре', 'Анна Смирнова', CURRENT_DATE + INTERVAL '1 day 12:00:00', CURRENT_DATE + INTERVAL '1 day 13:30:00', 'confirmed', NOW(), NOW()),
  ('booking-4', 'room-102', 'Отменённый семинар', 'Иван Сидоров', CURRENT_DATE + INTERVAL '1 day 09:00:00', CURRENT_DATE + INTERVAL '1 day 10:00:00', 'cancelled', NOW(), NOW()),
  ('booking-5', 'room-202', 'Ремонт оборудования', 'Администратор', CURRENT_DATE - INTERVAL '1 day' + INTERVAL '15:00:00', CURRENT_DATE - INTERVAL '1 day' + INTERVAL '16:00:00', 'completed', NOW(), NOW());

-- Seed settings
INSERT INTO "Setting" ("key", "value", "updatedAt") VALUES
  ('app.title', 'Room Booking', NOW()),
  ('booking.workdayStart', '09:00', NOW()),
  ('booking.workdayEnd', '18:00', NOW()),
  ('booking.maxDurationHours', '8', NOW()),
  ('notifications.email', 'admin@example.com', NOW()),
  ('profile.name', 'Администратор', NOW()),
  ('profile.email', 'admin@example.com', NOW()),
  ('profile.avatarUrl', '', NOW());
