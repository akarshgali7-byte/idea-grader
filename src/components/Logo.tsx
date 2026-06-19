export const Logo = () => {
  return (
    <div className="flex items-center gap-3 group">
      <div className="relative w-10 h-10 flex items-center justify-center">
        <div className="absolute inset-0 border border-border rotate-45 transition-transform duration-700 group-hover:rotate-[135deg]" />
        <div className="w-3.5 h-3.5 bg-foreground" />
      </div>
      <span className="text-2xl font-medium tracking-tight text-foreground">
        Busilyze
      </span>
    </div>
  );
};
