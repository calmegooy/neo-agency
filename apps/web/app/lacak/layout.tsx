import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lacak Permintaan | Neo Agency",
  description:
    "Pantau status peninjauan dan tindak lanjut permintaan konsultasi program kesehatan karyawan di Neo Agency.",
};

export default function TrackingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
