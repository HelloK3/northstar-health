import type { Metadata } from "next";
import { Reschedule } from "@/components/booking/reschedule";
import { PageHeader } from "@/components/page-header";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Reschedule appointment",
  robots: { index: false }, // personal pages shouldn't appear in search engines
};

/* RESCHEDULE (route: /appointments/reschedule?code=NS-XXXXXX) */
export default function ReschedulePage() {
  return (
    <>
      <PageHeader
        title="Reschedule appointment"
        description="Pick a new day and time. Your current appointment stays booked until you confirm."
        crumbs={[{ href: "/portal/dashboard", label: "Patient portal" }, { label: "Reschedule" }]}
      />
      <Container className="max-w-3xl py-10">
        <Reschedule />
      </Container>
    </>
  );
}
