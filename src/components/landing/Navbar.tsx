import { Button } from "@/components/ui/button";
import type { User } from "@supabase/supabase-js";

interface NavbarProps {
  user: User | null;
  onSignOut: () => void;
}

export const Navbar = ({ user, onSignOut }: NavbarProps) => {
  return (
    <nav className="w-full max-w-6xl mx-auto flex justify-between items-center p-8">
      <div className="text-2xl font-extrabold tracking-tighter text-foreground">
        WORDLINK<span className="text-primary">.IN</span>
      </div>

      <div className="hidden md:flex gap-8 items-center text-sm font-bold uppercase tracking-widest text-muted-foreground">
        <a href="#" className="hover:text-foreground transition">API</a>
        <a href="#" className="hover:text-foreground transition">Pricing</a>
        {user ? (
          <>
            <span className="text-xs normal-case tracking-normal">{user.email}</span>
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
            variant="outline"
            className="border border-primary text-primary hover:bg-primary hover:text-primary-foreground px-4 py-1 rounded-full font-bold transition"
          >
            Pro
          </Button>
        )}
      </div>

      {/* Mobile menu */}
      <div className="md:hidden flex items-center gap-4">
        {user ? (
          <Button 
            onClick={onSignOut}
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            Log out
          </Button>
        ) : (
          <Button 
            onClick={() => (window.location.href = "/auth")}
            variant="outline"
            size="sm"
            className="border border-primary text-primary rounded-full"
          >
            Pro
          </Button>
        )}
      </div>
    </nav>
  );
};
