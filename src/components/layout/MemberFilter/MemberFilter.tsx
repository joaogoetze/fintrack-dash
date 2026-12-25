import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useWorkspaceMembers } from "../../../hooks/useWorkspaceMembers";
import { useMemberFilterStore } from "../../../stores/memberFilterStore";
import { MemberFace } from "../../ui/MemberAvatar/MemberAvatar";

import "./MemberFilter.css";

const STACK_VISIBLE = 3;

interface MemberFilterProps {
  embedded?: boolean;
  onChosen?: () => void;
}

function MemberFilter({ embedded = false, onChosen }: MemberFilterProps) {
  const members = useWorkspaceMembers();
  const memberId = useMemberFilterStore((state) => state.memberId);
  const setMemberId = useMemberFilterStore((state) => state.setMemberId);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const selected = members.find((member) => member.id === memberId);
  const stacked = members.slice(0, STACK_VISIBLE);
  const overflow = Math.max(0, members.length - STACK_VISIBLE);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) => {
      return member.name.toLowerCase().includes(term) || member.email.toLowerCase().includes(term);
    });
  }, [members, query]);

  const closeMenu = () => {
    setIsOpen(false);
    setQuery("");
  };

  const openMenu = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
    setIsOpen(true);
  };

  useEffect(() => {
    if (embedded || !isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapperRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      closeMenu();
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [embedded, isOpen]);

  const choose = (next: number | "") => {
    setMemberId(next);
    closeMenu();
    onChosen?.();
  };

  const renderStack = (surface: "trigger" | "menu") => {
    if (stacked.length === 0) return null;
    return (
      <span className={`member-stack member-stack--${surface}`}>
        {stacked.map((member) => (
          <MemberFace
            key={member.id}
            name={member.name}
            avatarUrl={member.avatarUrl}
            initials="two"
          />
        ))}
        {overflow > 0 && <span className="member-stack-more">+{overflow}</span>}
      </span>
    );
  };

  const picker = (
    <>
      <span className="member-filter-heading">Membro</span>
      <label className="member-filter-search">
        <Search size={14} />
        <input
          type="search"
          value={query}
          placeholder="Buscar membro"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      {!query.trim() && (
        <button
          type="button"
          className={`member-filter-option ${memberId === "" ? "is-selected" : ""}`}
          aria-pressed={memberId === ""}
          onClick={() => choose("")}
        >
          {renderStack("menu")}
          <span className="member-filter-option-text">
            <span className="member-filter-option-name">Todos os membros</span>
          </span>
          {memberId === "" && <Check size={16} className="member-filter-check" />}
        </button>
      )}

      {filtered.map((member) => {
        const isSelected = member.id === memberId;
        return (
          <button
            key={member.id}
            type="button"
            className={`member-filter-option ${isSelected ? "is-selected" : ""}`}
            aria-pressed={isSelected}
            onClick={() => choose(member.id)}
          >
            <MemberFace
              name={member.name}
              avatarUrl={member.avatarUrl}
              className="member-face-row"
              initials="two"
            />
            <span className="member-filter-option-text">
              <span className="member-filter-option-name">{member.name}</span>
              <span className="member-filter-option-email">{member.email}</span>
            </span>
            {isSelected && <Check size={16} className="member-filter-check" />}
          </button>
        );
      })}

      {filtered.length === 0 && (
        <div className="member-filter-empty">Nenhum membro</div>
      )}
    </>
  );

  if (embedded) {
    return <div className="member-filter-embedded">{picker}</div>;
  }

  return (
    <div className="member-filter-wrapper" ref={wrapperRef}>
      <button
        type="button"
        ref={buttonRef}
        className={`member-filter-trigger ${isOpen ? "is-open" : ""} ${selected ? "has-selection" : ""}`}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={selected ? `Membro: ${selected.name}` : "Membro: Todos"}
        title={selected ? selected.name : "Todos os membros"}
      >
        {selected ? (
          <MemberFace
            name={selected.name}
            avatarUrl={selected.avatarUrl}
            className="member-face-trigger"
            initials="two"
          />
        ) : (
          renderStack("trigger")
        )}
        <span className="member-filter-label">{selected ? selected.name : "Todos"}</span>
        <ChevronDown size={15} className="member-filter-chevron" />
      </button>

      {isOpen && createPortal(
        <div
          className="member-filter-menu"
          ref={menuRef}
          role="dialog"
          aria-label="Membro"
          style={{ top: menuPos.top, right: menuPos.right }}
        >
          {picker}
        </div>,
        document.body
      )}
    </div>
  );
}

export default MemberFilter;
