import { DesignHeader } from "@/components/design-header";

// Shared shell for the rahmi.design pages: /design, /index and /index/[slug].
// Always white, regardless of the site-wide theme preference.
export default function DesignLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-white text-[#0a0a0a] [color-scheme:light]">
      <DesignHeader />
      {children}
    </div>
  );
}
