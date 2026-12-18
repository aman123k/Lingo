import React from "react";

const categories = [
  "All",
  "Grammar",
  "Vocabulary",
  "Business English",
  "Travel & Tourism",
  "Daily Scenarios",
  "Roleplay",
  "Characters",
  "Debates",
  "Interview Prep",
];

interface CategoryChipsProps {
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
}

const CategoryChips: React.FC<CategoryChipsProps> = ({ selectedCategory, setSelectedCategory }) => {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1 pb-3 px-4 sm:px-6 lg:px-8 scroll-smooth items-center border-b border-line">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => setSelectedCategory(category)}
          aria-pressed={selectedCategory === category}
          className={`flex-shrink-0 h-9 px-4 rounded-full font-semibold text-sm transition-colors duration-200 border cursor-pointer ${
            selectedCategory === category
              ? "bg-brand text-white border-brand"
              : "bg-white text-gray-500 border-gray-100 hover:border-brand hover:text-brand hover:shadow-md hover:bg-white"
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
};

export default CategoryChips;
