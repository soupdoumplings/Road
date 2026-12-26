import "leaflet/dist/leaflet.css";
import "./style.css";
export const metadata = {
  title: "Road · Kathmandu Valley",
  description: "Explore suppliers and the saved Monday route.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
