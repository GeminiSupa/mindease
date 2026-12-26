"use client";

import { useRef } from "react";
import Link from "next/link";
import { BrandMark, BrandName } from "./Brand";
import { DashboardIcon, type DashboardIconName } from "./DashboardIcon";
import { Avatar, PopMenu } from "./DashboardUI";

/** One page inside a menu item. Items with more than one page show them as tabs under the title. */
export type DashboardTab<Id extends string> = { id: Id; label: string; count?: number };

export type DashboardNavItem<Id extends string> = {
  id: Id;
  label: string;
  /** Short name for the phone tab bar. */
  tabLabel?: string;
  icon: DashboardIconName;
  /** How many things here wait for this person. Shown as a red badge. */
  count?: number;
  /** Heading above the item in the side menu. Items with the same group sit together. */
  group?: string;
  tabs?: Array<DashboardTab<Id>>;
  /** Opened from the account menu, so it is left out of the side menu and tab bar. */
  inAccountMenu?: boolean;
};

type Props<Id extends string> = {
  /** Names the menu for screen readers. */
  label: string;
  className?: string;
  items: Array<DashboardNavItem<Id>>;
  /** Items that get their own tab on phones. The rest open from More. */
  phoneTabs: Id[];
  active: Id;
  onSelect: (id: Id) => void;
  onSignOut: () => void;
  /** Replaces the item's name in the page title. */
  title?: string;
  account: { name: string; detail: string };
  busy?: boolean;
  children: React.ReactNode;
};

const holds = <Id extends string>(item: DashboardNavItem<Id>, id: Id) => item.id === id || Boolean(item.tabs?.some((tab) => tab.id === id));

/** The frame around every dashboard: side menu on wide screens, bottom tab bar on phones, title, tabs and account menu. */
export function DashboardShell<Id extends string>({ label, className = "", items, phoneTabs, active, onSelect, onSignOut, title, account, busy, children }: Props<Id>) {
  const sheet = useRef<HTMLDialogElement>(null);
  const current = items.find((item) => holds(item, active)) ?? items[0];
  const menuItems = items.filter((item) => !item.inAccountMenu);
  const tabItems = phoneTabs.flatMap((id) => menuItems.find((item) => item.id === id) ?? []);
  const moreItems = menuItems.filter((item) => !phoneTabs.includes(item.id));
  const accountItems = items.filter((item) => item.inAccountMenu).flatMap((item) => item.tabs ?? [{ id: item.id, label: item.label }]);
  const groups = [...new Set(menuItems.map((item) => item.group ?? ""))];

  function select(id: Id) {
    sheet.current?.close();
    onSelect(id);
    window.scrollTo({ top: 0 });
  }

  const row = (item: DashboardNavItem<Id>) => (
    <button aria-current={current.id === item.id ? "page" : undefined} className="dash-nav-item" key={item.id} onClick={() => select(item.id)} type="button">
      <DashboardIcon name={item.icon} />
      <span>{item.label}</span>
      {item.count ? <b>{item.count}</b> : null}
    </button>
  );
  const grouped = (list: Array<DashboardNavItem<Id>>) => groups.map((group) => {
    const inGroup = list.filter((item) => (item.group ?? "") === group);
    return inGroup.length ? <div className="dash-nav-group" key={group}>{group ? <h2>{group}</h2> : null}{inGroup.map(row)}</div> : null;
  });

  return (
    <main aria-busy={busy} className={`admin-shell dash ${className}`} data-active-section={active} id="main-content">
      <aside className="dash-sidebar">
        <Link className="dash-brand" href="/"><BrandMark /><span><BrandName /></span></Link>
        <nav aria-label={label}>{grouped(menuItems)}</nav>
      </aside>

      <section className="admin-content">
        <header className="dash-topbar">
          <div className="dash-topbar-row">
            <h1>{title ?? current.label}</h1>
            <PopMenu buttonClassName="dash-account" label={`Account: ${account.name}`} trigger={<><Avatar name={account.name} /><span className="dash-account-name"><strong>{account.name}</strong><small>{account.detail}</small></span></>}>
              <div className="dash-menu-head"><strong>{account.name}</strong><small>{account.detail}</small></div>
              {accountItems.map((item) => <button key={item.id} onClick={() => select(item.id)} type="button">{item.label}</button>)}
              <button className="danger" onClick={onSignOut} type="button">Sign out</button>
            </PopMenu>
          </div>
          {current.tabs ? (
            <nav aria-label={`${current.label} pages`} className="dash-tabs">
              {current.tabs.map((tab) => (
                <button aria-current={active === tab.id ? "page" : undefined} key={tab.id} onClick={() => select(tab.id)} type="button">
                  {tab.label}{tab.count ? <b>{tab.count}</b> : null}
                </button>
              ))}
            </nav>
          ) : null}
        </header>
        <div className="dash-body">{children}</div>
      </section>

      <nav aria-label={label} className="dash-tabbar">
        {tabItems.map((item) => (
          <button aria-current={current.id === item.id ? "page" : undefined} key={item.id} onClick={() => select(item.id)} type="button">
            <DashboardIcon name={item.icon} />
            <span>{item.tabLabel ?? item.label}</span>
            {item.count ? <b>{item.count}</b> : null}
          </button>
        ))}
        {moreItems.length ? (
          <button aria-haspopup="dialog" className={moreItems.includes(current) ? "current" : undefined} onClick={() => sheet.current?.showModal()} type="button">
            <DashboardIcon name="more" />
            <span>More</span>
            {moreItems.some((item) => item.count) ? <i><span className="dash-sr">Something needs your attention</span></i> : null}
          </button>
        ) : null}
      </nav>

      {moreItems.length ? (
        <dialog aria-label="More pages" className="dash-sheet" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }} ref={sheet}>
          <div className="dash-sheet-body">
            <header><strong>More</strong><button onClick={() => sheet.current?.close()} type="button">Done</button></header>
            {grouped(moreItems)}
          </div>
        </dialog>
      ) : null}
    </main>
  );
}
