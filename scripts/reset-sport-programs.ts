import { PrismaClient, type Prisma } from "@prisma/client";

const prisma = new PrismaClient();

function buildSportDays(
  totalDays: number,
  sportLabel: string,
  locationType: "ONLINE" | "HYBRID",
  venue: string | null,
  workoutOptions: string[]
): Prisma.ProgramDayCreateWithoutProgramInput[] {
  const days: Prisma.ProgramDayCreateWithoutProgramInput[] = [];
  for (let i = 1; i <= totalDays; i++) {
    const isRest = i % 7 === 4;
    const isMeetup = locationType === "HYBRID" && i % 7 === 0;

    if (isRest) {
      days.push({
        dayNumber: i,
        title: `Day ${i}: Active Recovery & Mobility`,
        dayType: "REST_DAY",
        sleepRecommendation: "Target 8 Hours • Deep Sleep & Muscle Recovery",
        restInstructions: `Take a 20-minute easy walk, do light foam rolling, and hydrate with 2.5–3L water to recover from ${sportLabel}.`,
        mealRecommendation: "Prioritize lean protein, leafy greens, and electrolytes for recovery.",
      });
    } else if (isMeetup) {
      days.push({
        dayNumber: i,
        title: `Day ${i}: Community ${sportLabel} Session`,
        dayType: "CONNECTION_DAY",
        sleepRecommendation: "Target 8 Hours • Pre-Session Rest",
        meetupLink: "https://meet.google.com/zera-community-circle",
        onsiteVenue: venue || "Gelora Bung Karno, Jakarta",
        onsiteSchedule: "06:30 – 08:30 WIB • Community Session & Form Check",
        mealRecommendation: "Pre-session light carbs + hydration 45–60 mins before activity.",
      });
    } else {
      days.push({
        dayNumber: i,
        title: `Day ${i}: ${sportLabel} Conditioning (Part ${i})`,
        dayType: "TRAINING_DAY",
        workoutOptionsJson: workoutOptions,
        sleepRecommendation: "Target 7.5–8 Hours • Sleep before 22:30 WIB",
        videoUrl: "https://www.youtube.com/watch?v=sTANio_2E0Q",
        videoChecklistJson: [
          "5 min dynamic warm-up & joint activation",
          `20 min ${sportLabel.toLowerCase()} main drill`,
          "5 min cool-down stretch & breathwork",
        ],
        mealRecommendation:
          "Balanced whole-food meals with complex carbs, lean protein, and adequate hydration.",
      });
    }
  }
  return days;
}

async function ensureCategory(name: string) {
  return prisma.masterCategory.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

async function ensureEquipment(name: string) {
  return prisma.masterEquipment.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

async function ensureCommitment(name: string) {
  return prisma.masterDailyCommitment.upsert({
    where: { name },
    update: {},
    create: { name },
  });
}

async function ensureOrganization() {
  return prisma.masterOrganization.upsert({
    where: { slug: "zera-sanctuary" },
    update: {},
    create: {
      name: "ZERA Sanctuary",
      slug: "zera-sanctuary",
      tagline: "Integrated Longevity & Mindful Movement",
      logoPath: "/image.webp",
      isVerified: true,
    },
  });
}

async function ensureCoach(name: string, title: string) {
  const existing = await prisma.masterCoach.findFirst({ where: { name } });
  if (existing) return existing;
  return prisma.masterCoach.create({ data: { name, title } });
}

async function main() {
  console.log("🧹 Removing existing program records (preserving users & daily logs)...");

  await prisma.cohortSupportRequest.deleteMany();
  await prisma.paymentTransaction.deleteMany({
    where: { enrollmentId: { not: null } },
  });
  await prisma.programDayCustomSubmission.deleteMany();
  await prisma.programDayCustomTask.deleteMany();
  await prisma.programDayProgress.deleteMany();
  await prisma.programEnrollment.deleteMany();
  await prisma.programCategory.deleteMany();
  await prisma.programCoach.deleteMany();
  await prisma.programEquipment.deleteMany();
  await prisma.programDay.deleteMany();
  await prisma.program.deleteMany();

  console.log("✅ Old programs cleared.");

  const org = await ensureOrganization();
  const [catRunning, catSoccer, catSwimming, catVolleyball] = await Promise.all([
    ensureCategory("Running"),
    ensureCategory("Soccer"),
    ensureCategory("Swimming"),
    ensureCategory("Volleyball"),
  ]);

  const [eqShoes, eqNone, eqGoggles] = await Promise.all([
    ensureEquipment("Running Shoes"),
    ensureEquipment("No Equipment (Bodyweight)"),
    ensureEquipment("Swimwear & Goggles"),
  ]);

  const [commit30, commit45] = await Promise.all([
    ensureCommitment("25 - 30 Mins / Day"),
    ensureCommitment("45 Mins / Day"),
  ]);

  const [coachJulian, coachMarcus, coachElena, coachSarah] = await Promise.all([
    ensureCoach("Coach Julian Thorne", "Endurance & Breathwork Specialist"),
    ensureCoach("Dr. Marcus Vance, ND", "Director of Longevity & Endurance"),
    ensureCoach("Coach Elena Rostova", "Agility & Athletic Conditioning"),
    ensureCoach("Coach Sarah Jenkins, CPT", "Court Power & Mobility Specialist"),
  ]);

  const now = new Date();
  const today00 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const oneDayMs = 24 * 60 * 60 * 1000;
  const hybridRegOpen = new Date(today00.getTime() - 2 * oneDayMs);
  const hybridRegDeadline = new Date(today00.getTime() + 5 * oneDayMs);
  const hybridStart = new Date(today00.getTime() + 7 * oneDayMs);
  const endIn21 = new Date(hybridStart.getTime() + 21 * oneDayMs);
  const endIn28 = new Date(hybridStart.getTime() + 28 * oneDayMs);

  const specs = [
    {
      title: "Jakarta 5K Fun Run Club",
      slug: "fun-run-club",
      description:
        "Social 5K fun run program built for steady aerobic base, easy pacing, and weekend community runs.",
      coverImagePath: "/programs/fun-run.webp",
      locationType: "HYBRID" as const,
      city: "Jakarta Selatan",
      venueAddress: "Gelora Bung Karno (GBK) Ring Road, Senayan",
      durationDays: 21,
      actualPrice: 200000,
      discountPercentage: 25,
      price: 150000,
      minQuota: 5,
      maxQuota: 40,
      difficultyLevel: "BEGINNER" as const,
      registrationOpenAt: hybridRegOpen,
      registrationDeadlineAt: hybridRegDeadline,
      startAt: hybridStart,
      endAt: endIn21,
      categoryId: catRunning.id,
      coachId: coachJulian.id,
      equipmentId: eqShoes.id,
      commitmentId: commit30.id,
      workoutOptions: ["Easy 3K Jog", "Interval Strides", "Mobility & Core"],
      sportLabel: "Fun Run",
    },
    {
      title: "Marathon Endurance Protocol",
      slug: "marathon-endurance-protocol",
      description:
        "Structured 30-day online marathon endurance block focusing on threshold pacing, fueling, and recovery.",
      coverImagePath: "/programs/marathon.webp",
      locationType: "ONLINE" as const,
      city: null,
      venueAddress: null,
      durationDays: 30,
      actualPrice: 450000,
      discountPercentage: 22,
      price: 350000,
      minQuota: 5,
      maxQuota: 50,
      difficultyLevel: "ADVANCED" as const,
      registrationOpenAt: null,
      registrationDeadlineAt: null,
      startAt: null,
      endAt: null,
      categoryId: catRunning.id,
      coachId: coachMarcus.id,
      equipmentId: eqShoes.id,
      commitmentId: commit45.id,
      workoutOptions: ["Tempo Run", "Long Aerobic Run", "Cadence & Strength"],
      sportLabel: "Marathon",
    },
    {
      title: "Mini Soccer Agility & Stamina",
      slug: "soccer-agility-stamina",
      description:
        "High-tempo soccer conditioning program combining sprint repeatability, footwork agility, and weekend match play.",
      coverImagePath: "/programs/soccer.webp",
      locationType: "HYBRID" as const,
      city: "Jakarta Selatan",
      venueAddress: "Senayan Mini Soccer Pitch, Jakarta",
      durationDays: 28,
      actualPrice: 350000,
      discountPercentage: 20,
      price: 280000,
      minQuota: 10,
      maxQuota: 28,
      difficultyLevel: "INTERMEDIATE" as const,
      registrationOpenAt: hybridRegOpen,
      registrationDeadlineAt: hybridRegDeadline,
      startAt: hybridStart,
      endAt: endIn28,
      categoryId: catSoccer.id,
      coachId: coachElena.id,
      equipmentId: eqNone.id,
      commitmentId: commit45.id,
      workoutOptions: ["Sprint Intervals", "Agility Ladder Drills", "Core Stability"],
      sportLabel: "Soccer",
    },
    {
      title: "Lap Swimming & Breath Control",
      slug: "lap-swimming-breath-control",
      description:
        "Low-impact full-body swim conditioning to improve freestyle efficiency, lung capacity, and shoulder mobility.",
      coverImagePath: "/programs/swim.webp",
      locationType: "HYBRID" as const,
      city: "Jakarta Pusat",
      venueAddress: "GBK Aquatic Center, Senayan",
      durationDays: 21,
      actualPrice: 400000,
      discountPercentage: 20,
      price: 320000,
      minQuota: 4,
      maxQuota: 24,
      difficultyLevel: "INTERMEDIATE" as const,
      registrationOpenAt: hybridRegOpen,
      registrationDeadlineAt: hybridRegDeadline,
      startAt: hybridStart,
      endAt: endIn21,
      categoryId: catSwimming.id,
      coachId: coachJulian.id,
      equipmentId: eqGoggles.id,
      commitmentId: commit30.id,
      workoutOptions: ["Freestyle Technique", "50m Pace Repeats", "Shoulder Mobility"],
      sportLabel: "Swimming",
    },
    {
      title: "Volleyball Court Power & Jump",
      slug: "volleyball-court-power",
      description:
        "Explosive plyometrics, landing mechanics, and lateral court speed tailored for indoor & beach volleyball.",
      coverImagePath: "/programs/volleyball.webp",
      locationType: "HYBRID" as const,
      city: "Jakarta Selatan",
      venueAddress: "GOR Bulungan Court, Kebayoran Baru",
      durationDays: 21,
      actualPrice: 300000,
      discountPercentage: 20,
      price: 240000,
      minQuota: 6,
      maxQuota: 24,
      difficultyLevel: "INTERMEDIATE" as const,
      registrationOpenAt: hybridRegOpen,
      registrationDeadlineAt: hybridRegDeadline,
      startAt: hybridStart,
      endAt: endIn21,
      categoryId: catVolleyball.id,
      coachId: coachSarah.id,
      equipmentId: eqNone.id,
      commitmentId: commit30.id,
      workoutOptions: ["Plyometric Jump", "Lateral Footwork", "Rotational Core"],
      sportLabel: "Volleyball",
    },
  ];

  const createdPrograms = [];
  for (const spec of specs) {
    const prog = await prisma.program.create({
      data: {
        title: spec.title,
        batchNumber: 1,
        slug: spec.slug,
        description: spec.description,
        coverImagePath: spec.coverImagePath,
        locationType: spec.locationType,
        city: spec.city,
        venueAddress: spec.venueAddress,
        status: "PUBLISHED",
        durationDays: spec.durationDays,
        actualPrice: spec.actualPrice,
        discountPercentage: spec.discountPercentage,
        price: spec.price,
        minQuota: spec.minQuota,
        maxQuota: spec.maxQuota,
        difficultyLevel: spec.difficultyLevel,
        registrationOpenAt: spec.registrationOpenAt,
        registrationDeadlineAt: spec.registrationDeadlineAt,
        startAt: spec.startAt,
        endAt: spec.endAt,
        organizationId: org.id,
        dailyCommitmentId: spec.commitmentId,
        days: {
          create: buildSportDays(
            spec.durationDays,
            spec.sportLabel,
            spec.locationType,
            spec.venueAddress,
            spec.workoutOptions
          ),
        },
        categories: { create: [{ categoryId: spec.categoryId }] },
        coaches: { create: [{ coachId: spec.coachId }] },
        equipments: { create: [{ equipmentId: spec.equipmentId }] },
      },
    });
    createdPrograms.push(prog);
    console.log(`  ✅ Created: ${prog.title} (${prog.coverImagePath})`);
  }

  console.log(`🎉 Successfully recreated ${createdPrograms.length} sport programs!`);
}

main()
  .catch((err) => {
    console.error("❌ Failed to reset sport programs:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
