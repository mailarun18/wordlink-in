import { Button } from "@/components/ui/button";
import type { User } from "@supabase/supabase-js";

interface NavbarProps {
  user: User | null;
  onSignOut: () => void;
}

export const Navbar = ({ user, onSignOut }: NavbarProps) => {
  return (
    <nav className="flex items-center justify-between px-8 py-6 bg-card shadow-sm">
      <div className="text-2xl font-bold text-primary">
        WordLink<span className="text-secondary">.in</span>
      </div>
      
      <div className="hidden md:flex space-x-8 font-medium text-muted-foreground">
        <a href="#features" className="hover:text-secondary transition-colors">Features</a>
        <a href="#about" className="hover:text-secondary transition-colors">About</a>
      </div>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            <span className="text-sm text-muted-foreground hidden md:block">{user.email}</span>
            <Button 
              onClick={onSignOut}
              variant="ghost"
              className="text-muted-foreground hover:text-foreground"
            >
              Log out
            </Button>
          </>
        ) : (
          <Button 
            onClick={() => (window.location.href = "/auth")}
            className="bg-primary text-primary-foreground px-6 py-2 rounded-full font-semibold hover:bg-primary/90 transition"
          >
            Contact Us
          </Button>
        )}
      </div>
    </nav>
  );
};
