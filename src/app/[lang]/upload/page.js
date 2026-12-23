import AdminUploadView from "@/app/upload/AdminUploadView";

export const metadata = {
  title: "Sotarix Private Console",
  robots: { index: false, follow: false },
};

export default function LocalizedUploadPage() {
  return <AdminUploadView />;
}