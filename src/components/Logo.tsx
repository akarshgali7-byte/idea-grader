export const Logo = () => {
  return (
    <div className="flex items-center gap-3 group select-none">
      <div className="relative w-10 h-10 flex items-center justify-center">
        <div className="absolute inset-0 border border-primary/40 rotate-45 transition-transform duration-700 group-hover:rotate-[135deg] group-hover:border-primary" />
        <div className="w-3.5 h-3.5 bg-primary shadow-[0_0_10px_rgba(245,158,11,0.2)]" />
      </div>
      <span className="text-2xl font-semibold tracking-tight text-foreground font-serif italic">
        Busilyze
      </span>
    </div>
  );
};
