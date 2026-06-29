"use server";
import { logError } from "@/lib/logger";

import { Resend } from "resend";
import { render } from "react-email";
import { StatusChangeEmail } from "@/emails/StatusChangeEmail";
import { ResolvedRepairerEmail } from "@/emails/ResolvedRepairerEmail";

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
