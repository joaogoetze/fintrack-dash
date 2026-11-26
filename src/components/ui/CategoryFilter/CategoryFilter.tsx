import type { Category } from "../../../types";

import SelectField from "../SelectField/SelectField";

import "./CategoryFilter.css";

export type CategoryFilterValue = number | "" | "nenhuma";

interface CategoryFilterProps {
  categories: Category[];
  value: CategoryFilterValue;
  onChange: (categoryId: CategoryFilterValue) => void;
}

function CategoryFilter({ categories, value, onChange }: CategoryFilterProps) {
  return (
    <div className="category-filter">
      <SelectField
        id="category-filter"
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          if (next === "") onChange("");
          else if (next === "nenhuma") onChange("nenhuma");
          else onChange(Number(next));
        }}
      >
        <option value="">Todas as categorias</option>
        <option value="nenhuma">Sem categoria</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </SelectField>
    </div>
  );
}

export default CategoryFilter;
