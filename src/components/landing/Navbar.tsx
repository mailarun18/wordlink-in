import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import type { User } from "@supabase/supabase-js";

interface NavbarProps {
  user: User | null;
  onSignOut: () => void;
}

export const Navbar = ({ user, onSignOut }: NavbarProps) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-4 left-4 right-4 z-50 transition-all duration-300 rounded-full mx-auto max-w-6xl ${
        scrolled
          ? "bg-card/95 backdrop-blur-md shadow-lg"
          : "bg-card/90 backdrop-blur-sm"
      }`}
    >
      <div className="px-4 md:px-8">
        <div className="flex items-center justify-between h-14 md:h-16">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center transition-transform group-hover:scale-110">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">
              WordLink<span className="text-primary">*</span>
            </span>
          </a>

          {/* Auth buttons */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="hidden md:block text-sm text-muted-foreground">
                  {user.email}
                </span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={onSignOut}
                  className="rounded-full"
                >
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => (window.location.href = "/auth")}
                  className="text-foreground hover:text-primary rounded-full"
                >
                  Log in
                </Button>
                <Button
                  size="sm"
                  onClick={() => (window.location.href = "/auth")}
                  className="bg-primary hover:bg-forest text-primary-foreground rounded-full px-6 font-semibold"
                >
                  Sign up free
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
