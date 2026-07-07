import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendPushToZoneFollowers } from "@/lib/services/notification.service";

export async function GET(request: Request) {
  const authHeader = request.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const breachedIssues = await prisma.issue.findMany({
      where: {
        slaDeadline: { lt: new Date() },
        status: { not: "RESOLVED" },
        slaNotifiedAt: null,
      },
      select: {
        id: true,
        title: true,
        zone: true,
        lat: true,
        lng: true,
      },
    });

    for (const issue of breachedIssues) {
      if (issue.zone) {
        const zone = await prisma.zone.findFirst({ where: { name: issue.zone } });
        if (zone) {
          void sendPushToZoneFollowers(zone.id, {
            title: `SLA Breach: ${issue.title}`,
            body: "This issue has passed its SLA deadline and is now overdue.",
            icon: "/icon.png",
            badge: "/badge.png",
            data: { url: `/?lat=${issue.lat}&lng=${issue.lng}` },
          });
        }
      }

      await prisma.issue.update({
        where: { id: issue.id },
        data: { slaNotifiedAt: new Date() },
      });
    }

    return NextResponse.json({ success: true, checked: breachedIssues.length });
  } catch (error) {
    console.error("[/api/cron/check-sla] Error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
