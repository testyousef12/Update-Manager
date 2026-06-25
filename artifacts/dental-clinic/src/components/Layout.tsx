import { ReactNode } from "react";
import { useApp } from "@/contexts/AppContext";
import Footer from "./Footer";

export default function Layout({ children }: { children: ReactNode }) {
  const { backgroundImage } = useApp();

  return (
    <div
      className="min-h-screen flex flex-col relative"
      style={
        backgroundImage
          ? {
              backgroundImage: `url(${backgroundImage})`,
              backgroundSize: "cover",
              backgroundAttachment: "fixed",
              backgroundPosition: "center",
            }
          : { background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)" }
      }
    >
      {backgroundImage && (
        <div className="fixed inset-0 bg-black/50 pointer-events-none z-0" />
      )}
      <div className="relative z-10 flex flex-col flex-1">
        {children}
      </div>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}
