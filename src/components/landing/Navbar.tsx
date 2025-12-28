import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link2 } from "lucide-react";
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
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/80 backdrop-blur-lg border-b border-border shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-navy flex items-center justify-center transition-transform group-hover:scale-105">
              <Link2 className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">
              WordLink<span className="text-primary">.in</span>
            </span>
          </a>

          {/* Auth buttons */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden md:block text-sm text-muted-foreground">
                  {user.email}
                </span>
                <Button variant="ghost" size="sm" onClick={onSignOut}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => (window.location.href = "/auth")}
                  className="text-foreground hover:text-primary"
                >
                  Log in
                </Button>
                <Button
                  size="sm"
                  onClick={() => (window.location.href = "/auth")}
                  className="bg-navy hover:bg-navy-dark text-primary-foreground rounded-xl px-5"
                >
                  Sign up Free
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
