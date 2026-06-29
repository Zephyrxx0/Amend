import { Html, Body, Container, Heading, Text, Link } from "react-email";

interface ResolvedRepairerEmailProps {
  repairerName: string;
  issueTitle: string;
  issueUrl: string;
}

export function ResolvedRepairerEmail({
  repairerName,
  issueTitle,
  issueUrl,
}: ResolvedRepairerEmailProps) {
  return (
    <Html lang="en">
      <Body style={{ backgroundColor: "#FAFAF9", margin: 0, padding: "24px" }}>
        <Container
          style={{
            maxWidth: 560,
            margin: "0 auto",
            backgroundColor: "#ffffff",
            borderRadius: 8,
            padding: 24,
          }}
        >
          <Heading style={{ color: "#F59E0B", fontSize: 20, margin: "0 0 16px" }}>
            Amend — Issue Resolved
          </Heading>

          <Text style={{ color: "#292524", fontSize: 14, lineHeight: 1.6 }}>
            Hi {repairerName},
          </Text>

          <Text style={{ color: "#292524", fontSize: 14, lineHeight: 1.6 }}>
            You resolved &ldquo;{issueTitle}&rdquo;. The reporter has been notified.
            Great work!
          </Text>

          <Link
            href={issueUrl}
            style={{ color: "#F59E0B", textDecoration: "underline", fontSize: 14 }}
          >
            View on Amend Map
          </Link>

          <Text
            style={{ color: "#78716C", fontSize: 12, lineHeight: 1.6, marginTop: 24 }}
          >
            Thank you for your service to Mumbai. — The Amend Team
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
