import BookingGuide from "../components/BookingGuide";

const title = "Online Psychologist in Lahore, Karachi and Islamabad";
const description = "Book an online psychologist in Lahore, Karachi, Islamabad, Rawalpindi or any city in Pakistan. Compare fees per session, training and languages.";
export const metadata = { title, description, alternates: { canonical: "/pakistan" }, openGraph: { title, description, url: "/pakistan", images: ["/og.png"] } };

export default function PakistanPage() {
  return <BookingGuide />;
}
