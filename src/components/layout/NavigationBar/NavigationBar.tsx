import { ArrowDownCircle, Ellipsis, LayoutDashboard, Receipt, Repeat, Tag, Wallet, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation } from "react-router-dom";

import "./NavigationBar.css";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard, end: true },
  { to: "/incomes", label: "Receitas", icon: Receipt },
  { to: "/expenses", label: "Despesas", icon: ArrowDownCircle },
  { to: "/wallets", label: "Carteiras", icon: Wallet },
  { to: "/categories", label: "Categorias", icon: Tag },
  { to: "/recurring", label: "Recorrentes", icon: Repeat },
];

const MOBILE_QUERY = "(max-width: 768px)";
const MOBILE_PRIMARY_COUNT = 4;
const MORE_MENU_WIDTH = 180;

function pathMatches(pathname: string, item: NavItem) {
  if (item.end) return pathname === item.to;
  if (item.to === "/recurring") {
    return pathname === "/recurring" || pathname.startsWith("/recurring-transactions");
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function linkClass(isActive: boolean) {
  return isActive ? "nav-link active" : "nav-link";
}

function NavigationBar() {
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const [visibleCount, setVisibleCount] = useState(NAV_ITEMS.length);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [moreForPath, setMoreForPath] = useState<string | null>(null);
  const [morePos, setMorePos] = useState({ top: 0, left: 0, up: false });
  const moreOpen = moreForPath === pathname;

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useLayoutEffect(() => {
    if (isMobile) return;
    const nav = navRef.current;
    const measure = measureRef.current;
    if (!nav || !measure) return;

    const fit = () => {
      const items = [...measure.querySelectorAll<HTMLElement>("[data-nav-measure='item']")];
      const more = measure.querySelector<HTMLElement>("[data-nav-measure='more']");
      if (items.length !== NAV_ITEMS.length || !more) return;
      const styles = getComputedStyle(measure);
      const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
      const available = nav.clientWidth;
      const moreWidth = more.getBoundingClientRect().width;
      const widths = items.map((item) => item.getBoundingClientRect().width);
      const allWidth = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
      if (allWidth <= available) {
        setVisibleCount(NAV_ITEMS.length);
        return;
      }
      let itemsWidth = 0;
      let count = 0;
      for (const width of widths) {
        const candidate = itemsWidth + (count > 0 ? gap : 0) + width;
        if (candidate + gap + moreWidth > available) break;
        itemsWidth = candidate;
        count += 1;
      }
      setVisibleCount(count);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [isMobile]);

  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (moreBtnRef.current?.contains(target) || moreMenuRef.current?.contains(target)) return;
      setMoreForPath(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreForPath(null);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  const showMore = isMobile || visibleCount < NAV_ITEMS.length;
  const visibleItems = isMobile
    ? NAV_ITEMS.slice(0, MOBILE_PRIMARY_COUNT)
    : NAV_ITEMS.slice(0, visibleCount);
  const overflowItems = isMobile
    ? NAV_ITEMS.slice(MOBILE_PRIMARY_COUNT)
    : showMore
      ? NAV_ITEMS.slice(visibleCount)
      : [];
  const moreActive = overflowItems.some((item) => pathMatches(pathname, item));

  const openMore = () => {
    const rect = moreBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const left = Math.max(8, Math.min(
        isMobile ? rect.right - MORE_MENU_WIDTH : rect.left,
        window.innerWidth - MORE_MENU_WIDTH - 8,
      ));
      setMorePos({
        top: isMobile ? rect.top - 8 : rect.bottom + 8,
        left,
        up: isMobile,
      });
    }
    setMoreForPath((openPath) => (openPath === pathname ? null : pathname));
  };

  return (
    <nav className="nav-bar" ref={navRef} aria-label="Principal">
      {!isMobile && (
        <div className="nav-bar-measure" ref={measureRef} aria-hidden="true">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <span key={item.to} className="nav-link" data-nav-measure="item">
                <Icon size={16} /> {item.label}
              </span>
            );
          })}
          <span className="nav-link nav-more-btn" data-nav-measure="more">
            <Ellipsis size={16} /> Mais
          </span>
        </div>
      )}
      <div className="nav-bar-visible">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => linkClass(item.end ? isActive : pathMatches(pathname, item))}
            >
              <Icon size={16} /> {item.label}
            </NavLink>
          );
        })}
        {showMore && (
          <button
            type="button"
            ref={moreBtnRef}
            className={`nav-link nav-more-btn${moreActive ? " active" : ""}${moreOpen ? " is-open" : ""}`}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            onClick={openMore}
          >
            <Ellipsis size={16} /> Mais
          </button>
        )}
      </div>
      {moreOpen && overflowItems.length > 0 && createPortal(
        <div
          className={`nav-more-menu${morePos.up ? " is-up" : ""}`}
          ref={moreMenuRef}
          role="menu"
          aria-label="Mais"
          style={{ top: morePos.top, left: morePos.left }}
        >
          {overflowItems.map((item) => {
            const Icon = item.icon;
            const current = pathMatches(pathname, item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                role="menuitem"
                className={`nav-more-item${current ? " is-current" : ""}`}
                onClick={() => setMoreForPath(null)}
              >
                <Icon size={16} />
                {item.label}
              </NavLink>
            );
          })}
        </div>,
        document.body
      )}
    </nav>
  );
}

export default NavigationBar;
