import { Sparkles } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="py-12 border-t border-border/30">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">
              WordLink<span className="text-primary">*</span>
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm text-foreground/70">
            <a href="#" className="hover:text-foreground transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-foreground transition-colors">
              Terms
            </a>
            <a href="#" className="hover:text-foreground transition-colors">
              Contact
            </a>
          </div>

          <p className="text-sm text-foreground/70">
            © {new Date().getFullYear()} WordLink. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
