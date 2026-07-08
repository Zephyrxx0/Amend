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

import { PrismaClient, IssueStatus, Role, Prisma, XPSource, BadgePool } from "@prisma/client";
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

async function seedResolutionPhotos(): Promise<string[]> {
  const photoDir = path.join(process.cwd(), "public", "seed-photos");

  // Ensure bucket exists (public: true for signed URL access)
  await supabase.storage.createBucket("seed-resolution-photos", {
    public: true,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  });

  const files = fs.existsSync(photoDir)
    ? fs.readdirSync(photoDir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    : [];

  if (files.length === 0) {
    console.log(
      "  No seed photos found in public/seed-photos/ — using placeholder URLs for resolution photos"
    );
    return Array.from(
      { length: 5 },
      (_, i) => `https://picsum.photos/seed/mumbai-resolution-${i + 1}/640/480`
    );
  }

  const urls: string[] = [];
  // Upload with "resolution-" prefix to distinguish from report photos
  for (const file of files.slice(0, 5)) {
    const prefixedName = `resolution-${file}`;
    const buffer = fs.readFileSync(path.join(photoDir, file));
    const { error } = await supabase.storage
      .from("seed-resolution-photos")
      .upload(prefixedName, buffer, { contentType: "image/jpeg", upsert: true });

    if (error) {
      console.warn(`  Failed to upload resolution photo ${file}:`, error.message);
      urls.push(`https://picsum.photos/seed/resolution-${file}/640/480`);
    } else {
      const { data } = supabase.storage
        .from("seed-resolution-photos")
        .getPublicUrl(prefixedName);
      urls.push(data.publicUrl);
    }
  }
  return urls;
}

async function seedUpvotes(
  allIssueIds: { id: string }[],
  userIds: string[],
  verifiedIssueIds: string[]
) {
  await prisma.upvote.deleteMany();
  console.log("👍 Creating upvote chains...");

  const upvotes: { userId: string; issueId: string; lat: number; lng: number }[] = [];
  const used = new Set<string>();

  for (const issueId of verifiedIssueIds) {
    // Pick 3 unique users per verified issue
    const shuffled = [...userIds].sort(() => Math.random() - 0.5);
    let count = 0;
    for (const userId of shuffled) {
      if (count >= 3) break;
      const key = `${userId}:${issueId}`;
      if (used.has(key)) continue;
      used.add(key);
      // Mumbai jittered coordinates
      upvotes.push({
        userId,
        issueId,
        lat: 19.05 + (Math.random() - 0.5) * 0.01,
        lng: 72.84 + (Math.random() - 0.5) * 0.01,
      });
      count++;
    }
  }

  await prisma.upvote.createMany({ data: upvotes });
  // Per D-02: each VERIFIED issue must have exactly 3 upvotes
  console.log(
    `  ✓ ${upvotes.length} upvotes across ${verifiedIssueIds.length} issues (${
      upvotes.length / verifiedIssueIds.length
    } per issue)`
  );
  return upvotes;
}

async function seedStatusHistory(
  allIssues: { id: string; status: string; reporterId: string }[],
  userIds: string[],
  resolverIds: string[]
) {
  await prisma.statusHistory.deleteMany();
  console.log("📋 Creating status history records...");

  const records: {
    issueId: string;
    fromStatus: IssueStatus;
    toStatus: IssueStatus;
    changedById: string;
    changedAt: Date;
    metadata: Prisma.InputJsonValue;
  }[] = [];

  // Separate issues by status
  const verifiedIssues = allIssues.filter((i) => i.status === "VERIFIED");
  const inProgressIssues = allIssues.filter((i) => i.status === "IN_PROGRESS");
  const resolvedIssues = allIssues.filter((i) => i.status === "RESOLVED");

  // REPORTED → VERIFIED transitions (for VERIFIED, IN_PROGRESS, and RESOLVED issues)
  // All issues that are no longer REPORTED were once verified by the community
  const transitionedFromReported = [...verifiedIssues, ...inProgressIssues, ...resolvedIssues];
  for (const issue of transitionedFromReported) {
    // Pick a random citizen as the "trigger" of community verification (3rd upvoter)
    const changedById = userIds[Math.floor(Math.random() * 5)]; // first 5 users are CITIZENs
    records.push({
      issueId: issue.id,
      fromStatus: IssueStatus.REPORTED,
      toStatus: IssueStatus.VERIFIED,
      changedById,
      changedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // ~10 days ago
      metadata: { trigger: "community_verification", upvoteCount: 3 },
    });
  }

  // VERIFIED → IN_PROGRESS transitions (2 issues claimed by repairers)
  const inProgressAndResolved = [...inProgressIssues, ...resolvedIssues];
  for (let i = 0; i < inProgressAndResolved.length; i++) {
    const issue = inProgressAndResolved[i];
    const changedById = resolverIds[i % resolverIds.length]; // repairer who claimed
    records.push({
      issueId: issue.id,
      fromStatus: IssueStatus.VERIFIED,
      toStatus: IssueStatus.IN_PROGRESS,
      changedById,
      changedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // ~5 days ago
      metadata: { trigger: "repairer_claim" },
    });
  }

  // IN_PROGRESS → RESOLVED transitions (2 resolved issues)
  for (let i = 0; i < resolvedIssues.length; i++) {
    const issue = resolvedIssues[i];
    const changedById = resolverIds[i % resolverIds.length]; // repairing repairer
    records.push({
      issueId: issue.id,
      fromStatus: IssueStatus.IN_PROGRESS,
      toStatus: IssueStatus.RESOLVED,
      changedById,
      changedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // ~2 days ago
      metadata: {
        trigger: "ai_verified_resolve",
        aiConfidence: 0.94,
        resolutionPhotoUrl: null, // filled by seedResolutionPhotos later
      },
    });
  }

  await prisma.statusHistory.createMany({ data: records });
  console.log(`  ✓ ${records.length} status history records created`);

  // Log breakdown
  const byTransition = records.reduce<Record<string, number>>((acc, r) => {
    const key = `${r.fromStatus}→${r.toStatus}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  Object.entries(byTransition).forEach(([k, v]) => console.log(`    ${k}: ${v}`));

  return records;
}

async function seedClaims(
  claimableIssueIds: string[],
  resolverIds: string[]
) {
  console.log("🔧 Assigning repairer claims...");

  const claims: { issueId: string; claimedById: string; claimedAt: Date }[] = [];

  for (let i = 0; i < claimableIssueIds.length; i++) {
    claims.push({
      issueId: claimableIssueIds[i],
      claimedById: resolverIds[i % resolverIds.length],
      claimedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // ~5 days ago
    });
  }

  // Update issues with claim assignments
  for (const claim of claims) {
    await prisma.issue.update({
      where: { id: claim.issueId },
      data: {
        claimedById: claim.claimedById,
        claimedAt: claim.claimedAt,
      },
    });
  }

  console.log(`  ✓ ${claims.length} issues claimed by repairers`);
  return claims;
}

async function seedXP(
  userIds: string[],
  topUserIds: [string, string, string]
) {
  await prisma.xPHistory.deleteMany();
  console.log("⭐ Creating XP history...");

  const XP_AMOUNTS = [150, 100, 50];
  const xpRecords: {
    userId: string;
    amount: number;
    source: XPSource;
    issueId?: string;
  }[] = [];

  // Top 3 users with graduated XP
  for (let i = 0; i < 3; i++) {
    const userId = topUserIds[i];
    const total = XP_AMOUNTS[i];

    // Base XP from major actions
    xpRecords.push({ userId, amount: 30, source: XPSource.RESOLVE });
    xpRecords.push({ userId, amount: 10, source: XPSource.REPORT });
    xpRecords.push({ userId, amount: 20, source: XPSource.VERIFIED_BONUS });
    xpRecords.push({ userId, amount: 5, source: XPSource.UPVOTE });
    xpRecords.push({ userId, amount: 5, source: XPSource.UPVOTE });

    // Fill remaining XP with REPORT and UPVOTE entries
    const baseAmount = 70; // 30 + 10 + 20 + 5 + 5
    const remaining = total - baseAmount;
    if (remaining > 0) {
      const reports = Math.floor(remaining / 10);
      for (let r = 0; r < reports; r++) {
        xpRecords.push({ userId, amount: 10, source: XPSource.REPORT });
      }
      const remainder = remaining % 10;
      if (remainder >= 5) {
        xpRecords.push({ userId, amount: 5, source: XPSource.UPVOTE });
      }
    }
  }

  // Other users: small XP (0-25)
  const otherUserIds = userIds.filter((id) => !topUserIds.includes(id as string));
  for (const userId of otherUserIds.slice(0, 3)) {
    // These users get 20, 10, or 5 XP
    const amounts = [20, 10, 5];
    const amt = amounts[otherUserIds.indexOf(userId) % amounts.length];
    if (amt >= 10) {
      xpRecords.push({ userId, amount: 10, source: XPSource.REPORT });
      if (amt >= 20) xpRecords.push({ userId, amount: 10, source: XPSource.REPORT });
    }
    if (amt % 10 >= 5) {
      xpRecords.push({ userId, amount: 5, source: XPSource.UPVOTE });
    }
  }

  await prisma.xPHistory.createMany({ data: xpRecords });

  // Update User.xp totals
  for (let i = 0; i < 3; i++) {
    await prisma.user.update({
      where: { id: topUserIds[i] },
      data: { xp: XP_AMOUNTS[i] },
    });
  }

  console.log(`  ✓ ${xpRecords.length} XP history records created`);
  console.log(`  ✓ Top users: ${XP_AMOUNTS.join(" / ")} XP`);
  return xpRecords;
}

async function seedBadges(
  userIds: string[],
  citizenBadgeUserId: string,
  repairerBadgeUserId: string
) {
  // Create badge definitions (idempotent upsert)
  console.log("🏅 Creating badges...");

  const badges = [
    {
      name: "Road Watcher",
      description: "Reported 5 or more issues to keep your streets safe",
      pool: BadgePool.CITIZEN,
      threshold: 5,
      icon: "eye",
    },
    {
      name: "Water Guardian",
      description: "Reported 3 water leakage issues in your neighborhood",
      pool: BadgePool.CITIZEN,
      threshold: 3,
      icon: "droplets",
    },
    {
      name: "Community Hero",
      description: "Verified 20 issues through upvotes — your neighbors trust you",
      pool: BadgePool.CITIZEN,
      threshold: 20,
      icon: "shield-check",
    },
    {
      name: "City Fixer",
      description: "Resolved 10 issues across Mumbai neighborhoods",
      pool: BadgePool.REPAIRER,
      threshold: 10,
      icon: "wrench",
    },
  ];

  const badgeIds: Record<string, string> = {};
  for (const badge of badges) {
    const created = await prisma.badge.upsert({
      where: { name: badge.name },
      create: badge,
      update: {},
    });
    badgeIds[badge.name] = created.id;
  }
  console.log(`  ✓ ${Object.keys(badgeIds).length} badge definitions`);

  // Award badges to specific users (delete + re-create for idempotency)
  await prisma.userBadge.deleteMany();

  // Citizen user: Road Watcher + Community Hero
  await prisma.userBadge.createMany({
    data: [
      {
        userId: citizenBadgeUserId,
        badgeId: badgeIds["Road Watcher"]!,
        earnedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      },
      {
        userId: citizenBadgeUserId,
        badgeId: badgeIds["Community Hero"]!,
        earnedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // Repairer user: City Fixer
  await prisma.userBadge.createMany({
    data: [
      {
        userId: repairerBadgeUserId,
        badgeId: badgeIds["City Fixer"]!,
        earnedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  console.log(`  ✓ Badges awarded: citizen user → Road Watcher + Community Hero, repairer user → City Fixer`);
  return badgeIds;
}

async function seedAIFallback(categoryMap: Record<string, string>) {
  // Per D-14: store fallback categorization per category for demo safety
  // This is informational — the fallback is used by the AI service at runtime
  // We just log that it exists; the UI handles fallback display
  const fallbackResults: Record<string, { category: string; severity: string; description: string }> = {};
  for (const [slug, categoryId] of Object.entries(categoryMap)) {
    const categoryName = SEED_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
    fallbackResults[slug] = {
      category: categoryName,
      severity: "Medium",
      description: `[AI Fallback] ${categoryName} detected. Live AI result would appear here.`,
    };
  }
  console.log(`  ✓ AI fallback results prepared for ${Object.keys(fallbackResults).length} categories`);
  return fallbackResults;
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

  // Phase 3.5: Seed Zone table (Phase 9 — MUST exist before issues reference zones)
  console.log("🗺️ Creating Mumbai zones...");
  await prisma.zone.deleteMany();

  const ZONE_SEED_DATA = [
    { name: "Bandra", lat: 19.055, lng: 72.840, radius: 1000 },
    { name: "Andheri", lat: 19.115, lng: 72.850, radius: 1000 },
    { name: "Powai", lat: 19.120, lng: 72.905, radius: 1000 },
    { name: "Colaba", lat: 18.915, lng: 72.825, radius: 1000 },
    { name: "Dadar", lat: 19.020, lng: 72.845, radius: 1000 },
    { name: "Juhu", lat: 19.100, lng: 72.825, radius: 1000 },
    { name: "Worli", lat: 19.015, lng: 72.820, radius: 1000 },
    { name: "Borivali", lat: 19.230, lng: 72.855, radius: 1000 },
  ];

  await prisma.zone.createMany({ data: ZONE_SEED_DATA });
  const zoneCount = await prisma.zone.count();
  console.log(`  ✓ ${zoneCount} zones created\n`);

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

  // Phase 5: Resolution photos (D-03)
  console.log("📸 Uploading resolution photos...");
  const resolutionPhotoUrls = await seedResolutionPhotos();
  console.log(`  ✓ ${resolutionPhotoUrls.length} resolution photo URLs ready\n`);

  // Phase 6: Upvotes (D-01, D-02)
  const allIssues = await prisma.issue.findMany({
    select: { id: true, status: true, reporterId: true },
  });
  const verifiedIssueIds = allIssues
    .filter((i) => i.status === "VERIFIED" || i.status === "IN_PROGRESS" || i.status === "RESOLVED")
    .map((i) => i.id);
  // Ensure at least 6 verified issues
  const targetVerified = verifiedIssueIds.slice(0, Math.max(6, verifiedIssueIds.length));
  await seedUpvotes(
    allIssues.map((i) => ({ id: i.id })),
    userIds,
    targetVerified
  );
  console.log();

  // Phase 7: Status History (D-01, D-02)
  // Repairer IDs: SEED_USERS indices 5,6,7 (Suresh, Divya, Vikram)
  const resolverIds = userIds.slice(5, 8); // indices 5,6,7 are REPAIRER users
  await seedStatusHistory(allIssues, userIds, resolverIds);

  // Phase 8: Claims (D-01, D-02)
  // Claim 2 issues that are IN_PROGRESS or RESOLVED
  const inProgressAndResolvedIds = allIssues
    .filter((i) => i.status === "IN_PROGRESS" || i.status === "RESOLVED")
    .map((i) => i.id)
    .slice(0, 2); // first 2 per RESEARCH.md Open Question 3
  await seedClaims(inProgressAndResolvedIds, resolverIds);

  // Update resolved issues with resolution photos
  const resolvedIds = allIssues
    .filter((i) => i.status === "RESOLVED")
    .map((i) => i.id)
    .slice(0, 2);
  for (let i = 0; i < resolvedIds.length; i++) {
    const photoUrl = resolutionPhotoUrls[i % resolutionPhotoUrls.length];
    await prisma.issue.update({
      where: { id: resolvedIds[i] },
      data: { resolutionPhotoUrl: photoUrl },
    });
  }
  console.log(`  ✓ ${resolvedIds.length} resolved issues updated with resolution photos\n`);

  // Phase 9: XP History (D-01, D-04)
  // Top 3 by XP: use citizen users [0, 1, 2] (Priya, Rahul, Ananya)
  const topUserIds: [string, string, string] = [
    userIds[0]!, // Priya Sharma — 150 XP
    userIds[1]!, // Rahul Verma — 100 XP
    userIds[2]!, // Ananya Patel — 50 XP
  ];
  await seedXP(userIds, topUserIds);
  console.log();

  // Phase 10: Badges (D-01, D-05)
  const citizenBadgeUserId = userIds[0]!; // Priya Sharma — citizen
  const repairerBadgeUserId = userIds[5]!; // Suresh Kumar — repairer
  await seedBadges(userIds, citizenBadgeUserId, repairerBadgeUserId);
  console.log();

  // Phase 11: AI Fallback (D-14)
  await seedAIFallback(categoryMap);
  console.log();

  console.log("\n✅ Seed complete!");
  console.log(
    `   Categories: ${SEED_CATEGORIES.length} | Users: ${SEED_USERS.length} | Issues: ${allIssues.length}`
  );
  console.log(
    `   Upvotes: verified | StatusHistory: complete | Claims: assigned | XP: graduated | Badges: awarded`
  );
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
