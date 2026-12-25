import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import { useAuthStore } from "../../../stores/authStore";
import { useMemberFilterStore } from "../../../stores/memberFilterStore";
import { useMonthStore } from "../../../stores/monthStore";
import { MONTH_PATTERN } from "../../../utils/monthUtils";
import MonthSlider from "../../ui/MonthSlider/MonthSlider";
import NavigationBar from "../NavigationBar/NavigationBar";
import WorkspaceSelector from "../WorkspaceSelector/WorkspaceSelector";

import "./Header.css";

const MONTH_INACTIVE_PATHS = new Set(["/wallets", "/recurring", "/recurring-transactions"]);
const MOBILE_QUERY = "(max-width: 768px)";
const MEMBER_FILTER_MIN_WIDTH = 100;

function Header() {
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const activeMonth = useMonthStore((state) => state.activeMonth);
  const setActiveMonth = useMonthStore((state) => state.setActiveMonth);
  const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const clearMemberFilter = useMemberFilterStore((state) => state.clear);
  const monthSliderInactive = MONTH_INACTIVE_PATHS.has(pathname);
  const urlMonthRef = useRef(params.get("month"));
  const toolsRef = useRef<HTMLDivElement | null>(null);
  const [memberInMenu, setMemberInMenu] = useState(
    () => typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches,
  );

  useEffect(() => {
    const fromUrl = params.get("month");
    const urlChanged = fromUrl !== urlMonthRef.current;
    urlMonthRef.current = fromUrl;
    const valid = fromUrl && MONTH_PATTERN.test(fromUrl) ? fromUrl : null;
    if (urlChanged && valid && valid !== activeMonth) {
      setActiveMonth(valid);
      return;
    }
    if (fromUrl !== activeMonth) {
      const next = new URLSearchParams(params);
      next.set("month", activeMonth);
      urlMonthRef.current = activeMonth;
      setParams(next, { replace: true });
    }
  }, [activeMonth, params, setActiveMonth, setParams]);

  useEffect(() => {
    clearMemberFilter();
  }, [activeWorkspaceId, clearMemberFilter]);

  useLayoutEffect(() => {
    const tools = toolsRef.current;
    if (!tools) return;

    const measure = () => {
      if (!window.matchMedia(MOBILE_QUERY).matches) {
        setMemberInMenu(false);
        return;
      }
      const month = tools.querySelector<HTMLElement>(".month-stepper");
      const bell = tools.querySelector<HTMLElement>(".notifications-wrapper");
      const avatar = tools.querySelector<HTMLElement>(".user-profile-widget");
      if (!month || !bell || !avatar) return;
      const leftover = tools.clientWidth
        - month.offsetWidth
        - bell.offsetWidth
        - avatar.offsetWidth
        - 24;
      setMemberInMenu(leftover < MEMBER_FILTER_MIN_WIDTH);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(tools);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <header className="app-header">
      <div className="header-container">
        <div className="header-bar">
          <NavigationBar />
          <div className="header-tools" ref={toolsRef}>
            <MonthSlider inactive={monthSliderInactive} />
            <WorkspaceSelector memberFilterInMenu={memberInMenu} />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
