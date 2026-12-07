import { create } from "zustand";

import { currentMonth, MONTH_PATTERN } from "../utils/monthUtils";

interface MonthStore {
    activeMonth: string;
    setActiveMonth: (month: string) => void;
}

function monthFromUrl(): string | null {
    if (typeof window === "undefined") return null;
    const value = new URLSearchParams(window.location.search).get("month");
    return value && MONTH_PATTERN.test(value) ? value : null;
}

export const useMonthStore = create<MonthStore>()((set) => ({
    activeMonth: monthFromUrl() ?? currentMonth(),
    setActiveMonth: (month) => set({ activeMonth: month }),
}));
