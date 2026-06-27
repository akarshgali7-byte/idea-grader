import { cn } from "@/lib/utils";

const SocialLink = ({
  href,
  label,
  children,
  className,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <a
    href={href}
    aria-label={label}
    className={cn(
      "p-2 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors",
      className
    )}
    target="_blank"
    rel="noopener noreferrer"
  >
    {children}
  </a>
);

const InstagramIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const LinkedInIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const GmailIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="0"
  >
    <path d="M2 5.5v13A2.5 2.5 0 0 0 4.5 21h15a2.5 2.5 0 0 0 2.5-2.5v-13A2.5 2.5 0 0 0 19.5 3h-15A2.5 2.5 0 0 0 2 5.5zm2 0 7 5 7-5v13h-14v-13z" />
    <path d="M4 5.5 12 11l8-5.5" fill="none" strokeWidth="1.5" />
  </svg>
);

export const Footer = () => {
  return (
    <footer className="border-t border-border/50 bg-background">
      <div className="max-w-4xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="font-serif italic text-lg text-foreground">Busilyze</span>
        <div className="flex items-center gap-2">
          <SocialLink href="#" label="Instagram (coming soon)">
            <InstagramIcon />
          </SocialLink>
          <SocialLink href="#" label="LinkedIn (coming soon)">
            <LinkedInIcon />
          </SocialLink>
          <SocialLink href="#" label="Gmail (coming soon)">
            <GmailIcon />
          </SocialLink>
        </div>
      </div>
    </footer>
  );
};
