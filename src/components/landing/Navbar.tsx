import { Button } from "@/components/ui/button";
import type { User } from "@supabase/supabase-js";

interface NavbarProps {
  user: User | null;
  onSignOut: () => void;
}

export const Navbar = ({ user, onSignOut }: NavbarProps) => {
  return (
    <nav className="flex items-center justify-between px-6 md:px-12 py-6">
      <div className="text-2xl font-extrabold tracking-tight text-foreground">
        WordLink<span className="text-primary">.in</span>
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
            variant="outline"
            className="border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground px-6 py-2 rounded-full font-bold transition duration-300"
          >
            Login
          </Button>
        )}
      </div>
    </nav>
  );
};