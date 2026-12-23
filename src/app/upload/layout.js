import "../globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700", "800"], variable: "--font-inter" });

export const metadata = {
  title: "Sotarix",
};

export default function UploadLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}
