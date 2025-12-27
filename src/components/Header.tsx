import { Link } from "react-router-dom";
import { Sparkles, Flame } from "lucide-react";

export function Header() {
  return (
    <header className="hn-header sticky top-0 z-50">
      <div className="container max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 font-bold text-lg group">
              <div className="w-8 h-8 bg-primary-foreground text-primary flex items-center justify-center rounded-lg font-mono text-base font-bold shadow-lg group-hover:scale-105 transition-transform">
                <Flame className="w-5 h-5" />
              </div>
              <span className="text-primary-foreground">
                <span className="hidden sm:inline">AI Hacker News</span>
                <span className="sm:hidden">AI HN</span>
              </span>
            </Link>
            
            <nav className="hidden sm:flex items-center gap-4 text-sm text-primary-foreground/80">
              <Link to="/" className="hover:text-primary-foreground transition-colors hover:underline underline-offset-4">
                top
              </Link>
              <span className="opacity-50">|</span>
              <span className="flex items-center gap-1.5 text-primary-foreground">
                <Sparkles className="w-3.5 h-3.5" />
                AI Enhanced
              </span>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
