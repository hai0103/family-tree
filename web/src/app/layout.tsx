import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/hooks/useAuthContext";

export const metadata: Metadata = {
  title: "Gia Phả - Quản lý Gia phả Gia đình",
  description: "Ứng dụng quản lý gia phả gia đình, sơ đồ phả hệ, lịch biểu sự kiện, kết nối các thành viên trong gia đình.",
  keywords: ["gia phả", "phả hệ", "gia đình", "sơ đồ", "family tree"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
