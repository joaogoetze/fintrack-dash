import { create } from "zustand";

interface MemberFilterState {
  memberId: number | "";
  setMemberId: (memberId: number | "") => void;
  clear: () => void;
}

export const useMemberFilterStore = create<MemberFilterState>((set) => ({
  memberId: "",
  setMemberId: (memberId) => set({ memberId }),
  clear: () => set({ memberId: "" }),
}));
