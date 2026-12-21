import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { TokenDietApp } from "@/components/TokenDietApp";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <HeroSection />
      <TokenDietApp />
    </div>
  );
}
