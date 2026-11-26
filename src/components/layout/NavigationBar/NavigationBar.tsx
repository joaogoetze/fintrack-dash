import { ArrowDownCircle, CreditCard, LayoutDashboard, Receipt, Repeat, Tag, Wallet } from "lucide-react";
import { NavLink } from "react-router-dom";

import "./NavigationBar.css";

function NavigationBar() {
    const getLinkClass = ({ isActive }: { isActive: boolean }) =>
        isActive ? "nav-link active" : "nav-link";

    return (
        <nav className="nav-bar">
            <NavLink to="/" className={getLinkClass} end>
                <LayoutDashboard size={16} /> Visão geral
            </NavLink>
            <NavLink to="/incomes" className={getLinkClass}>
                <Receipt size={16} /> Receitas
            </NavLink>
            <NavLink to="/expenses" className={getLinkClass}>
                <ArrowDownCircle size={16} /> Despesas
            </NavLink>
            <NavLink to="/categories" className={getLinkClass}>
                <Tag size={16} /> Categorias
            </NavLink>
            <NavLink to="/recurring" className={getLinkClass}>
                <Repeat size={16} /> Recorrentes
            </NavLink>
            <NavLink to="/wallets" className={getLinkClass}>
                <Wallet size={16} /> Carteiras
            </NavLink>
            <NavLink to="/payment-methods" className={getLinkClass}>
                <CreditCard size={16} /> Métodos
            </NavLink>
        </nav>
    );
}

export default NavigationBar;
