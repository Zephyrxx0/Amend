"use server";
import { logError } from "@/lib/logger";

import { Resend } from "resend";
import { render } from "react-email";
import { StatusChangeEmail } from "@/emails/StatusChangeEmail";
import { ResolvedRepairerEmail } from "@/emails/ResolvedRepairerEmail";
import { AQISpikeEmail } from "@/emails/AQISpikeEmail";

const resend = new Resend(process.env.RESEND_API_KEY!);
const FROM = "Amend <onboarding@resend.dev>";

interface StatusChangeParams {
  toEmail: string;
  reporterName: string;
  issueTitle: string;
  oldStatus: string;
  newStatus: string;
  issueUrl: string;
}

/** Send status change notification to the reporter. Non-blocking — never throws (D-16). */
export async function sendStatusChangeEmail(params: StatusChangeParams): Promise<void> {
  try {
    const html = await render(
      StatusChangeEmail({
        reporterName: params.reporterName,
        issueTitle: params.issueTitle,
        oldStatus: params.oldStatus,
        newStatus: params.newStatus,
        issueUrl: params.issueUrl,
      })
    );

    await resend.emails.send({
      from: FROM,
      to: params.toEmail,
      subject: `Your issue "${params.issueTitle}" is now ${params.newStatus}`,
      html,
    });
  } catch (error) {
    logError("[email.service] sendStatusChangeEmail failed:", error);
  }
}

interface ResolvedRepairerParams {
  toEmail: string;
  repairerName: string;
  issueTitle: string;
  issueUrl: string;
}

/** Send resolve confirmation to the repairer. Non-blocking — never throws (D-16). */
export async function sendResolvedRepairerEmail(params: ResolvedRepairerParams): Promise<void> {
  try {
    const html = await render(
      ResolvedRepairerEmail({
        repairerName: params.repairerName,
        issueTitle: params.issueTitle,
        issueUrl: params.issueUrl,
      })
    );

    await resend.emails.send({
      from: FROM,
      to: params.toEmail,
      subject: `Issue resolved — "${params.issueTitle}"`,
      html,
    });
  } catch (error) {
    logError("[email.service] sendResolvedRepairerEmail failed:", error);
  }
}

export interface AQISpikeParams {
  toEmail: string;
  userName: string;
  zoneName: string;
  aqi: number;
  category: string;
  mapUrl: string;
}

/** Send AQI spike alert to a follower. Non-blocking — never throws. */
export async function sendAQISpikeEmail(params: AQISpikeParams): Promise<void> {
  try {
    const html = await render(
      AQISpikeEmail({
        userName: params.userName,
        zoneName: params.zoneName,
        aqi: params.aqi,
        category: params.category,
        mapUrl: params.mapUrl,
      })
    );

    await resend.emails.send({
      from: FROM,
      to: params.toEmail,
      subject: `AQI Alert: ${params.zoneName} — ${params.aqi} ${params.category}`,
      html,
    });
  } catch (error) {
    logError("[email.service] sendAQISpikeEmail failed:", error);
  }
}
