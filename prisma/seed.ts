/**
 * Seed script — populates Mumbai demo data
 * Run: npx prisma db seed  (requires tsx in devDependencies)
 * Re-runnable: idempotent (deletes issues before re-inserting, upserts users/categories)
 *
 * D-10: ~40 issues, status mix: 50% REPORTED, 25% VERIFIED, 10% IN_PROGRESS, 15% RESOLVED
 * D-11: 5 Citizens, 3 Repairers, 1 Admin
 * D-12: seed photos from public/seed-photos/ uploaded to Supabase Storage
 * D-18: 6 categories
 */

import { PrismaClient, IssueStatus, Role } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// D-18: 6 categories
const SEED_CATEGORIES = [
  { name: "Pothole", slug: "pothole" },
  { name: "Streetlight", slug: "streetlight" },
  { name: "Garbage", slug: "garbage" },
  { name: "Water Leakage", slug: "water-leakage" },
  { name: "Illegal Dumping", slug: "illegal-dumping" },
  { name: "Damaged Signage", slug: "damaged-signage" },
];

// D-11: 9 users — 5 Citizens, 3 Repairers, 1 Admin
const SEED_USERS = [
  { name: "Priya Sharma", email: "citizen1@mend-demo.dev", role: Role.CITIZEN },
  { name: "Rahul Verma", email: "citizen2@mend-demo.dev", role: Role.CITIZEN },
  { name: "Ananya Patel", email: "citizen3@mend-demo.dev", role: Role.CITIZEN },
  { name: "Arjun Nair", email: "citizen4@mend-demo.dev", role: Role.CITIZEN },
  { name: "Meera Iyer", email: "citizen5@mend-demo.dev", role: Role.CITIZEN },
  { name: "Suresh Kumar", email: "repairer1@mend-demo.dev", role: Role.REPAIRER },
  { name: "Divya Menon", email: "repairer2@mend-demo.dev", role: Role.REPAIRER },
  { name: "Vikram Singh", email: "repairer3@mend-demo.dev", role: Role.REPAIRER },
  { name: "Aditya Joshi", email: "admin@mend-demo.dev", role: Role.ADMIN },
];

// Mumbai neighborhoods with real coordinates
const NEIGHBORHOODS = [
  { name: "Bandra West", lat: 19.055, lng: 72.840 },
  { name: "Andheri East", lat: 19.115, lng: 72.850 },
  { name: "Powai", lat: 19.120, lng: 72.905 },
  { name: "Colaba", lat: 18.915, lng: 72.825 },
  { name: "Dadar", lat: 19.020, lng: 72.845 },
  { name: "Juhu", lat: 19.100, lng: 72.825 },
  { name: "Worli", lat: 19.015, lng: 72.820 },
  { name: "Vile Parle", lat: 19.100, lng: 72.850 },
];

// Issue titles per category
const ISSUE_TITLES: Record<string, string[]> = {
  pothole: [
    "Large pothole on SV Road",
    "Deep crater near bus stop",
    "Road damaged after monsoon",
    "Multiple potholes near school",
    "Dangerous pothole on highway",
    "Pothole causing traffic jams",
    "Crater forming on main street",
  ],
  streetlight: [
    "Streetlight not working since 3 days",
    "Dark stretch on residential road",
    "Flickering streetlight dangerous at night",
    "Broken lamppost near junction",
    "Entire block without lighting",
    "Streetlight damaged by tree branch",
    "Old LED needs replacement",
  ],
  garbage: [
    "Garbage bin overflowing for 2 days",
    "Waste not collected this week",
    "Open garbage burning on roadside",
    "Pile of waste outside school",
    "Garbage truck not coming regularly",
    "Stench from uncollected waste",
    "Overflowing bin near market",
  ],
  "water-leakage": [
    "Pipeline burst near junction",
    "Water leaking from underground pipe",
    "Visible water wastage on road",
    "Sewage mixing with drinking water",
    "Manhole leaking contaminated water",
    "Tap water supply disrupted",
    "Water logging due to pipe burst",
  ],
  "illegal-dumping": [
    "Construction debris dumped illegally",
    "Chemical waste dumped near playground",
    "Rubble blocking footpath",
    "Waste dumped on vacant plot",
    "Illegal dumping near residential area",
    "Hazardous material abandoned",
    "Old furniture dumped on road",
  ],
  "damaged-signage": [
    "Traffic sign missing from junction",
    "Speed limit sign knocked down",
    "Road marking completely faded",
    "Stop sign damaged by vehicle",
    "Directional sign broken and misleading",
    "Pedestrian crossing marking invisible",
    "No parking sign missing",
  ],
};

const DESCRIPTIONS: Record<string, string> = {
  pothole:
    "Large pothole causing damage to vehicles and posing risk to cyclists. Needs urgent repair.",
  streetlight:
    "Streetlight has been non-functional for days creating safety hazard especially for women walking at night.",
  garbage:
    "Garbage not collected for multiple days. Creating hygiene issues and attracting animals.",
  "water-leakage":
    "Water pipeline leakage observed. Significant water wastage and road becoming slippery.",
  "illegal-dumping":
    "Construction debris or waste dumped illegally blocking public space and causing nuisance.",
  "damaged-signage":
    "Signage damaged or missing creating confusion for drivers and safety hazard at this junction.",
};

function jitter(): number {
  return (Math.random() - 0.5) * 0.01; // ±0.005 degrees ≈ 500m
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function uploadSeedPhotos(): Promise<string[]> {
  const photoDir = path.join(process.cwd(), "public", "seed-photos");

  // Ensure bucket exists (public: true)
  await supabase.storage.createBucket("seed-photos", {
    public: true,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  });

  const files = fs.existsSync(photoDir)
    ? fs.readdirSync(photoDir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    : [];

  if (files.length === 0) {
    console.log(
      "  No seed photos found in public/seed-photos/ — using placeholder URLs"
    );
    // Return placeholder Unsplash-style URLs for Mumbai infrastructure
    return Array.from(
      { length: 10 },
      (_, i) =>
        `https://picsum.photos/seed/mumbai-${i + 1}/640/480`
    );
  }

  const urls: string[] = [];
  for (const file of files.slice(0, 10)) {
    const buffer = fs.readFileSync(path.join(photoDir, file));
    const { error } = await supabase.storage
      .from("seed-photos")
      .upload(file, buffer, { contentType: "image/jpeg", upsert: true });

    if (error) {
      console.warn(`  Failed to upload ${file}:`, error.message);
      urls.push(`https://picsum.photos/seed/${file}/640/480`);
    } else {
      const { data } = supabase.storage
        .from("seed-photos")
        .getPublicUrl(file);
      urls.push(data.publicUrl);
    }
  }
  return urls;
}

async function main() {
  console.log("🌱 Seeding Mumbai demo data...\n");

  // Phase 1: Seed categories
  console.log("📂 Creating categories...");
  const categoryMap: Record<string, string> = {};
  for (const cat of SEED_CATEGORIES) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: cat,
      update: {},
    });
    categoryMap[cat.slug] = created.id;
  }
  console.log(`  ✓ ${SEED_CATEGORIES.length} categories\n`);

  // Phase 2: Seed users
  console.log("👥 Creating users...");
  const userIds: string[] = [];
  for (const user of SEED_USERS) {
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=F59E0B&color=fff&size=128`;
    const created = await prisma.user.upsert({
      where: { email: user.email },
      create: {
        name: user.name,
        email: user.email,
        image: avatarUrl,
        emailVerified: new Date(),
        role: user.role,
      },
      update: { role: user.role }, // keep role correct on re-seed
    });
    userIds.push(created.id);
  }
  console.log(`  ✓ ${SEED_USERS.length} users (5 Citizens, 3 Repairers, 1 Admin)\n`);

  // Phase 3: Upload photos
  console.log("📸 Preparing seed photos...");
  const photoUrls = await uploadSeedPhotos();
  console.log(`  ✓ ${photoUrls.length} photo URLs ready\n`);

  // Phase 4: Seed issues — idempotent (delete all first)
  console.log("📍 Creating ~40 issues across Mumbai neighborhoods...");
  await prisma.issue.deleteMany();

  // D-10: 50% REPORTED, 25% VERIFIED, 10% IN_PROGRESS, 15% RESOLVED
  // ~40 issues = 20 REPORTED, 10 VERIFIED, 4 IN_PROGRESS, 6 RESOLVED
  const statusPool: IssueStatus[] = [
    ...Array(20).fill(IssueStatus.REPORTED),
    ...Array(10).fill(IssueStatus.VERIFIED),
    ...Array(4).fill(IssueStatus.IN_PROGRESS),
    ...Array(6).fill(IssueStatus.RESOLVED),
  ];
  // Shuffle
  for (let i = statusPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [statusPool[i], statusPool[j]] = [statusPool[j], statusPool[i]];
  }

  const slugs = Object.keys(categoryMap);
  let issueIndex = 0;
  const issues = [];

  for (const neighborhood of NEIGHBORHOODS) {
    const issueCount = randomInt(4, 6); // 4-6 per neighborhood = ~40 total
    for (let i = 0; i < issueCount; i++) {
      const slug = slugs[issueIndex % slugs.length];
      const status = statusPool[issueIndex % statusPool.length];
      const ageDays = randomInt(1, 60);
      const createdAt = daysAgo(ageDays);
      const resolvedAt =
        status === IssueStatus.RESOLVED
          ? new Date(createdAt.getTime() + randomInt(1, 5) * 24 * 60 * 60 * 1000)
          : null;

      const titles = ISSUE_TITLES[slug];
      const title = titles[i % titles.length];

      issues.push({
        title,
        description: DESCRIPTIONS[slug],
        photoUrl: photoUrls[issueIndex % photoUrls.length],
        status,
        lat: neighborhood.lat + jitter(),
        lng: neighborhood.lng + jitter(),
        categoryId: categoryMap[slug],
        reporterId: userIds[issueIndex % userIds.length],
        createdAt,
        resolvedAt,
        slaDeadline: new Date(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000), // 30-day SLA
      });

      issueIndex++;
    }
  }

  await prisma.issue.createMany({ data: issues });
  console.log(`  ✓ ${issues.length} issues created\n`);

  const counts = await prisma.issue.groupBy({
    by: ["status"],
    _count: true,
  });
  counts.forEach((c) => console.log(`    ${c.status}: ${c._count}`));

  console.log("\n✅ Seed complete!");
  console.log(
    `   Categories: ${SEED_CATEGORIES.length} | Users: ${SEED_USERS.length} | Issues: ${issues.length}`
  );
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
