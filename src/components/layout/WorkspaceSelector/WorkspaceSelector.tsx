import { Check, ChevronDown, LogOut, Moon, Settings, Sun, WalletCards } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useAuthStore } from "../../../stores/authStore";
import { useThemeStore } from "../../../stores/themeStore";
import InviteModal from "../InviteModal/InviteModal";
import MemberFilter from "../MemberFilter/MemberFilter";
import NotificationsPopover from "../NotificationsPopover/NotificationsPopover";

import "./WorkspaceSelector.css";

export const WorkspaceSelector: React.FC<{ memberFilterInMenu?: boolean }> = ({
  memberFilterInMenu = false,
}) => {
  const { user, workspaces, activeWorkspaceId, setActiveWorkspaceId, logout } = useAuthStore();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSpacesOpen, setIsSpacesOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const closeMenu = () => {
    setIsSpacesOpen(false);
    setIsMenuOpen(false);
  };

  const openMenu = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
    setIsMenuOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (widgetRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      closeMenu();
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isSpacesOpen) {
        setIsSpacesOpen(false);
        return;
      }
      closeMenu();
    };
    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen, isSpacesOpen]);

  if (!user) return null;

  const activeWorkspace = workspaces.find((ws) => ws.id === activeWorkspaceId);

  return (
    <div className="user-workspace-controls">
      {!memberFilterInMenu && <MemberFilter />}
      <NotificationsPopover />

      <div className="user-profile-widget" ref={widgetRef}>
        <button
          type="button"
          ref={buttonRef}
          className="user-avatar-button"
          onClick={() => (isMenuOpen ? closeMenu() : openMenu())}
          aria-expanded={isMenuOpen}
          aria-haspopup="dialog"
          title={user.name}
        >
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="user-avatar" />
          ) : (
            <div className="user-avatar-fallback">
              {user.name.charAt(0).toUpperCase()}
            </div>
          )}
        </button>

        {isMenuOpen && createPortal(
          <div
            className="user-menu"
            ref={menuRef}
            role="dialog"
            aria-label="Conta"
            style={{ top: menuPos.top, right: menuPos.right }}
          >
            <div className="user-menu-header">
              <span className="user-menu-name">{user.name}</span>
              <span className="user-menu-email">{user.email}</span>
            </div>
            {memberFilterInMenu && (
              <div className="user-menu-member">
                <MemberFilter embedded onChosen={closeMenu} />
              </div>
            )}
            <div className="user-menu-spaces">
              <span className="user-menu-spaces-label">Espaço</span>
              <button
                type="button"
                className={`user-menu-space is-current${isSpacesOpen ? " is-open" : ""}`}
                aria-expanded={workspaces.length > 1 ? isSpacesOpen : undefined}
                aria-haspopup={workspaces.length > 1 ? "listbox" : undefined}
                disabled={workspaces.length <= 1}
                onClick={() => {
                  if (workspaces.length > 1) setIsSpacesOpen((open) => !open);
                }}
              >
                <WalletCards size={16} />
                <span className="user-menu-space-name">{activeWorkspace?.name ?? "Espaço"}</span>
                {workspaces.length > 1 && (
                  <ChevronDown size={16} className="user-menu-space-chevron" />
                )}
              </button>
              {isSpacesOpen && workspaces.length > 1 && (
                <div className="user-menu-spaces-picker" role="listbox" aria-label="Espaços">
                  {workspaces.map((ws) => {
                    const selected = ws.id === activeWorkspaceId;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className={`user-menu-space${selected ? " is-selected" : ""}`}
                        onClick={() => {
                          if (!selected) setActiveWorkspaceId(ws.id);
                          closeMenu();
                        }}
                      >
                        <WalletCards size={16} />
                        <span className="user-menu-space-name">{ws.name}</span>
                        {selected && <Check size={16} className="user-menu-space-check" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              className="user-menu-item"
              onClick={() => {
                closeMenu();
                setIsModalOpen(true);
              }}
            >
              <Settings size={16} />
              Gerenciar espaço
            </button>
            <div className="user-menu-theme">
              <div className="theme-segment" role="radiogroup" aria-label="Tema">
                <button
                  type="button"
                  className={`theme-segment-btn ${theme === "dark" ? "is-active" : ""}`}
                  role="radio"
                  aria-checked={theme === "dark"}
                  aria-label="Tema escuro"
                  onClick={() => setTheme("dark")}
                >
                  <Moon size={15} />
                </button>
                <button
                  type="button"
                  className={`theme-segment-btn ${theme === "light" ? "is-active" : ""}`}
                  role="radio"
                  aria-checked={theme === "light"}
                  aria-label="Tema claro"
                  onClick={() => setTheme("light")}
                >
                  <Sun size={15} />
                </button>
              </div>
            </div>
            <button
              type="button"
              className="user-menu-item user-menu-item-danger"
              onClick={logout}
            >
              <LogOut size={16} />
              Sair
            </button>
          </div>,
          document.body
        )}
      </div>

      <InviteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialTab="info"
      />
    </div>
  );
};

export default WorkspaceSelector;
