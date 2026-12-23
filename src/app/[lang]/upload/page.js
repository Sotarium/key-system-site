import AdminUploadView from "@/app/upload/AdminUploadView";

export const metadata = {
  title: "Sotarix",
  robots: { index: false, follow: false },
};

export default function LocalizedUploadPage() {
  return <AdminUploadView />;
}
