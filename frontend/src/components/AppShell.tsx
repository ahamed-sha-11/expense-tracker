// The frame around every logged-in screen: side rail on the left, the screen in the inset area.

import { NavLink, Outlet } from "react-router-dom";
import { useUser } from "../auth/AuthContext";
import { CategoriesProvider } from "../data/CategoriesContext";
import { CardIcon, ChatIcon, HomeIcon, LeafIcon, SlidersIcon } from "./Icons";

export function AppShell() {
  const user = useUser();
  const initial = user.username.slice(0, 1).toUpperCase();

  return (
    <CategoriesProvider>
      <div className="shell">
        <aside className="rail">
          <div className="profile">
            <div className="avatar" aria-hidden="true">
              {initial}
            </div>
            <strong>{user.username}</strong>
            <span>{user.timezone}</span>
          </div>

          <nav className="nav" aria-label="Main">
            <NavLink to="/" end>
              <HomeIcon />
              <span>Overview</span>
            </NavLink>
            <NavLink to="/transactions">
              <CardIcon />
              <span>Transactions</span>
            </NavLink>
            <NavLink to="/assistant">
              <ChatIcon />
              <span>Assistant</span>
            </NavLink>
            <NavLink to="/settings">
              <SlidersIcon />
              <span>Settings</span>
            </NavLink>
          </nav>

          <div className="brand">
            <LeafIcon />
            Budget Tracker
          </div>
        </aside>

        <main className="stage">
          <Outlet />
        </main>
      </div>
    </CategoriesProvider>
  );
}
