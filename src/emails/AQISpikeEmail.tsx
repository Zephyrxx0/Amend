import { Html, Body, Container, Heading, Text, Link } from "react-email";
import * as React from "react";

interface AQISpikeEmailProps {
  userName: string;
  zoneName: string;
  aqi: number;
  category: string;
  mapUrl: string;
}

export const AQISpikeEmail: React.FC<AQISpikeEmailProps> = ({
  userName,
  zoneName,
  aqi,
  category,
  mapUrl,
}) => {
  return (
    <Html>
      <Body style={{ backgroundColor: "#FAFAF9", margin: 0, padding: "24px", fontFamily: "sans-serif" }}>
        <Container style={{ border: "1px solid #E7E5E4", borderRadius: "8px", margin: "40px auto", padding: "24px", maxWidth: "560px", backgroundColor: "#ffffff" }}>
          <Heading style={{ color: "#F59E0B", fontSize: "24px", fontWeight: "600", textAlign: "center", padding: 0, margin: "24px 0" }}>
            Amend — Air Quality Alert
          </Heading>
          <Text style={{ color: "#1C1917", fontSize: "16px", lineHeight: "24px" }}>
            Hi {userName},
          </Text>
          <Text style={{ color: "#1C1917", fontSize: "16px", lineHeight: "24px" }}>
            Air quality in <strong>{zoneName}</strong> has deteriorated to <strong>{aqi} — {category}</strong>.
          </Text>
          <Text style={{ color: "#57534E", fontSize: "14px", lineHeight: "20px" }}>
            Consider limiting outdoor activity if you are in a sensitive group.
          </Text>
          <Text style={{ textAlign: "center", marginTop: "32px", marginBottom: "32px" }}>
            <Link
              href={mapUrl}
              style={{ backgroundColor: "#F59E0B", borderRadius: "4px", color: "#ffffff", fontSize: "14px", fontWeight: "600", textDecoration: "none", textAlign: "center", padding: "12px 20px", display: "inline-block" }}
            >
              View on Amend Map
            </Link>
          </Text>
          <Text style={{ color: "#A8A29E", fontSize: "14px", lineHeight: "24px" }}>
            Thank you for helping keep Mumbai better. — The Amend Team
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default AQISpikeEmail;
