import { useEffect, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import { useMonthStore } from "../../../stores/monthStore";
import { MONTH_PATTERN } from "../../../utils/monthUtils";
import MonthSlider from "../../ui/MonthSlider/MonthSlider";
import NavigationBar from "../NavigationBar/NavigationBar";
import WorkspaceSelector from "../WorkspaceSelector/WorkspaceSelector";

import "./Header.css";

const MONTH_INACTIVE_PATHS = new Set(["/wallets", "/payment-methods", "/recurring", "/recurring-transactions"]);

function Header() {
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const activeMonth = useMonthStore((state) => state.activeMonth);
  const setActiveMonth = useMonthStore((state) => state.setActiveMonth);
  const monthSliderInactive = MONTH_INACTIVE_PATHS.has(pathname);
  const urlMonthRef = useRef(params.get("month"));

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

  return (
    <header className="app-header">
      <div className="header-container">
        <div className="header-bar">
          <NavigationBar />
          <div className="header-tools">
            <MonthSlider inactive={monthSliderInactive} />
            <WorkspaceSelector />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
