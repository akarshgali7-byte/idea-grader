import { NavLink } from "@/components/NavLink";
import { Logo } from "@/components/Logo";

export const TopNav = () => {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
        <NavLink to="/" className="focus:outline-none">
          <Logo />
        </NavLink>
        <nav className="flex items-center gap-1">
          <NavLink
            to="/"
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-md"
            activeClassName="text-foreground bg-muted"
          >
            Analyze
          </NavLink>
          <NavLink
            to="/best-practices"
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-md"
            activeClassName="text-foreground bg-muted"
          >
            Best Practices
          </NavLink>
        </nav>
      </div>
    </header>
  );
};
