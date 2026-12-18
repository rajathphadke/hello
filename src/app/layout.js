import "./globals.css";
import { PlannerProvider } from "@/context/PlannerContext";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "StudyFlow — AI Study Planner",
  description: "Smart AI-powered study schedules built around your exam dates",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-indigo-100 selection:text-indigo-900">
        <PlannerProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <div className="flex-1 pb-20 sm:pb-10">{children}</div>
          </div>
        </PlannerProvider>
      </body>
    </html>
  );
}
