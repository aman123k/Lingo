import React from "react";
import { Search } from "lucide-react";

interface ExploreHeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

const ExploreHeader: React.FC<ExploreHeaderProps> = ({ searchQuery, setSearchQuery }) => {
  return (
    <header className="pt-5 pb-3 px-4 sm:px-6 lg:px-8 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">Explore</h1>
      </div>

      <div className="relative group">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand transition-colors duration-300"
          size={20}
        />
        <input
          type="text"
          placeholder="Search for topics, characters, or scenarios..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white border border-gray-200 rounded-2xl h-12 pl-12 pr-4 outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all duration-300 text-base placeholder:text-gray-400"
        />
      </div>
    </header>
  );
};

export default ExploreHeader;
