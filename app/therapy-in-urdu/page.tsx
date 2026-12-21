import BookingGuide from "../components/BookingGuide";

const title = "Urdu-Speaking Therapists Online";
const description = "Find therapists who list Urdu as a session language, compare qualifications and fees, and request an online appointment.";
export const metadata = { title, description, alternates: { canonical: "/therapy-in-urdu" }, openGraph: { title, description, url: "/therapy-in-urdu", images: ["/og.png"] } };

export default function UrduPage() {
  return <BookingGuide urdu />;
}
