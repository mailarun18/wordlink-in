import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { ShortenerCard } from "@/components/landing/ShortenerCard";
import { RecentLinks } from "@/components/landing/RecentLinks";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { Footer } from "@/components/landing/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { User } from "@supabase/supabase-js";

interface IndexProps {
  user: User | null;
}

const Index = ({ user }: IndexProps) => {
  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      toast({ title: "Signed out", description: "You have been signed out successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col items-center">
      <Navbar user={user} onSignOut={handleSignOut} />
      <HeroSection />
      <ShortenerCard user={user} />
      <RecentLinks />
      <FeaturesSection />
      <Footer />
    </main>
  );
};

export default Index;
