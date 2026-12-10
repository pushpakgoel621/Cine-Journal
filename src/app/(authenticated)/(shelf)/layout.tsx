import LibraryTabs from "@/components/library/LibraryTabs";

// Library, Watchlist, Lists and Diary are one section with shared tabs.
export default function ShelfLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LibraryTabs />
      {children}
    </>
  );
}
