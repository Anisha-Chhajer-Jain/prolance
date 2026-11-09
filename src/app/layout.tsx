import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prolance | Freelancer Workspace",
  description: "A simple workspace for managing freelance projects and clients.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
