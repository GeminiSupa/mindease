import BookingGuide from "../components/BookingGuide";

const title = "Online Therapy in Lahore, Karachi and Islamabad";
const description = "Compare online therapists serving Lahore, Karachi and Islamabad. Check training, session languages and fees, and request a private video appointment.";
export const metadata = { title, description, alternates: { canonical: "/pakistan" }, openGraph: { title, description, url: "/pakistan", images: ["/og.png"] } };

export default function PakistanPage() {
  return <BookingGuide />;
}
