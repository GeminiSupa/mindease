import BookingGuide from "../components/BookingGuide";

const title = "Urdu-Speaking Therapists and Psychologists Online";
const description = "Find an Urdu-speaking therapist or psychologist online. Compare training and session fees, and book a private video session from Pakistan or abroad.";
export const metadata = { title, description, alternates: { canonical: "/therapy-in-urdu" }, openGraph: { title, description, url: "/therapy-in-urdu", images: ["/og.png"] } };

export default function UrduPage() {
  return <BookingGuide urdu />;
}
