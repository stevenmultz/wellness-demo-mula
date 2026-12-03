import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetSession,
  mockDailyLogFindMany,
  mockBodyMetricFindMany,
  mockEnrollmentFindMany,
  mockTrackingPassFindMany,
  mockGetServerLocale,
} = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockDailyLogFindMany: vi.fn(),
  mockBodyMetricFindMany: vi.fn(),
  mockEnrollmentFindMany: vi.fn(),
  mockTrackingPassFindMany: vi.fn(),
  mockGetServerLocale: vi.fn(async () => "en"),
}));

vi.mock("@/wellness/security/session", () => ({
  getWellnessSession: mockGetSession,
}));

vi.mock("@/wellness/i18n/server", () => ({
  getServerLocale: mockGetServerLocale,
}));

vi.mock("@/wellness/db", () => ({
  prisma: {
    userDailyLog: { findMany: mockDailyLogFindMany },
    userBodyMetricLog: { findMany: mockBodyMetricFindMany },
    programEnrollment: { findMany: mockEnrollmentFindMany },
    trackingPassPlan: { findMany: mockTrackingPassFindMany },
  },
}));

import { GET as homeGet } from "@/app/api/dashboard/home/route";
import { GET as programsGet } from "@/app/api/dashboard/programs/route";

const BASE_SESSION = {
  userId: "user_1",
  email: "member@zera.id",
  fullName: "Member One",
  phone: "08123456789",
  age: 29,
  dateOfBirth: null,
  avatarPath: null,
  gender: "MALE",
  occupation: "Engineer",
  address: null,
  city: "Jakarta",
  province: "DKI Jakarta",
  emergencyContactName: null,
  emergencyContactPhone: null,
  role: "USER",
  status: "ACTIVE",
  preferredLocale: "en",
  trackingAccessUntil: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

describe("API Routes: /api/dashboard/home & /api/dashboard/programs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/dashboard/home returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValueOnce(null);

    const res = await homeGet();
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(body.success).toBe(false);
  });

  it("GET /api/dashboard/home returns user-scoped daily logs, streaks, metrics & pass plans", async () => {
    mockGetSession.mockResolvedValueOnce(BASE_SESSION);
    mockDailyLogFindMany
      .mockResolvedValueOnce([
        {
          id: "dl_1",
          userId: "user_1",
          logDate: new Date("2026-05-10T00:00:00Z"),
          bedtime: "22:30",
          wakeTime: "06:30",
          sleepDurationMinutes: 480,
          sleepFeeling: "FRESH",
          waterMl: 2000,
          urineColor: null,
          stepsCount: 8000,
          stepsBurnedKcal: 320,
          caloriesKcal: 1800,
          carbsG: 180,
          proteinG: 120,
          fatG: 50,
          mealsCount: 3,
          mealFeeling: null,
          mealQualityMode: "WHOLE_FOOD",
          mealEntriesJson: [],
          extraWorkouts: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ])
      .mockResolvedValueOnce([]);
    mockBodyMetricFindMany.mockResolvedValueOnce([]);
    mockEnrollmentFindMany.mockResolvedValueOnce([]);
    mockTrackingPassFindMany.mockResolvedValueOnce([
      {
        id: "tp_1",
        slug: "monthly-pass",
        name: "Monthly Pass",
        description: "30 days",
        durationDays: 30,
        actualPrice: 99000,
        discountPercentage: 0,
        price: 99000,
        isActive: true,
        sortOrder: 1,
        customTerms: null,
      },
    ]);

    const res = await homeGet();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(body.success).toBe(true);
    expect(body.initialDailyLogs).toHaveLength(1);
    expect(body.initialLoggedDateKeys).toContain("2026-05-10");
    expect(body.trackingPassPlans).toHaveLength(1);
    expect(mockDailyLogFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: "user_1" }),
      })
    );
  });

  it("GET /api/dashboard/programs returns 401 when unauthenticated", async () => {
    mockGetSession.mockResolvedValueOnce(null);

    const res = await programsGet();
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(body.success).toBe(false);
  });

  it("GET /api/dashboard/programs strips protected day details for non-ACTIVE enrollments", async () => {
    mockGetSession.mockResolvedValueOnce(BASE_SESSION);
    mockEnrollmentFindMany.mockResolvedValueOnce([
      {
        id: "enr_pending",
        userId: "user_1",
        programId: "prog_1",
        status: "PENDING_PAYMENT",
        attendanceMode: "ONLINE",
        paymentReference: "ref_1",
        invoiceExpiresAt: null,
        paidAt: null,
        approvedAt: null,
        validUntilAt: null,
        createdAt: new Date("2026-05-01T00:00:00Z"),
        transactions: [{ qrisStringOrUrl: "qris_1" }],
        program: {
          id: "prog_1",
          title: "Core Strength",
          batchNumber: 1,
          slug: "core-strength",
          description: "Program desc",
          coverImagePath: null,
          introVideoUrl: null,
          status: "PUBLISHED",
          locationType: "ONLINE",
          city: null,
          venueAddress: null,
          communityLink: null,
          price: 150000,
          actualPrice: 150000,
          discountPercentage: 0,
          minQuota: 1,
          maxQuota: 20,
          durationDays: 14,
          difficultyLevel: "BEGINNER",
          startAt: null,
          endAt: null,
          registrationOpenAt: null,
          registrationDeadlineAt: null,
          deletedAt: null,
          customTerms: null,
          targetState: null,
          methodology: null,
          expectedBenefitsJson: null,
          scientificReferencesJson: null,
          programGuidelinesJson: null,
          categories: [{ category: { name: "Strength" } }],
          coaches: [{ coach: { name: "Coach A", title: "Lead" } }],
          equipments: [],
          dailyCommitmentRef: { name: "20m/day" },
          organization: { name: "Zera", logoPath: null, isVerified: true },
          _count: { days: 1, enrollments: 3 },
          days: [
            {
              id: "day_1",
              dayNumber: 1,
              title: "Secret Workout",
              dayType: "TRAINING_DAY",
              workoutOptionsJson: '["Secret Move"]',
              sleepRecommendation: "8h",
              dayNotificationsJson: null,
              videoUrl: "https://secret.example/video.mp4",
              videoChecklistJson: '["Move 1"]',
              mealRecommendation: "Secret meal",
              meetupLink: "https://meet.example/room",
              mapLink: null,
              eventTitle: null,
              eventHost: null,
              eventDetails: "Secret details",
              onsiteVenue: null,
              onsiteSchedule: null,
              restInstructions: null,
              progresses: [],
              customTasks: [],
            },
          ],
        },
      },
    ]);
    mockDailyLogFindMany.mockResolvedValueOnce([]);

    const res = await programsGet();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(body.success).toBe(true);
    expect(body.myPrograms).toHaveLength(1);
    expect(body.allPrograms).toHaveLength(1);
    expect(body.allPrograms[0].days[0].videoUrl).toBeNull();
    expect(body.allPrograms[0].days[0].workoutOptions).toEqual([]);
    expect(body.allPrograms[0].days[0].meetupLink).toBeNull();
  });
});
