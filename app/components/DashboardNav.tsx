"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { DashboardIcon, type DashboardIconName } from "./DashboardIcon";

export type DashboardNavItem<Id extends string> = {
  id: Id;
  label: string;
  /** Short name for the phone tab bar. */
  tabLabel?: string;
  icon: DashboardIconName;
  count?: number;
  /** Red badge: something is waiting for this person. Other counts stay neutral. */
  urgent?: boolean;
};

type Props<Id extends string> = {
  label: string;
  items: Array<DashboardNavItem<Id>>;
  /** Sections that get their own tab on phones. The rest open from More. */
  tabs: Id[];
  active: Id;
  onSelect: (id: Id) => void;
  onSignOut: () => void;
};

/** Sidebar on wide screens; floating tab bar with a More sheet on phones. */
export function DashboardNav<Id extends string>({ label, items, tabs, active, onSelect, onSignOut }: Props<Id>) {
  const sheet = useRef<HTMLDialogElement>(null);
  const tabItems = tabs.flatMap((id) => items.find((item) => item.id === id) ?? []);
  const moreItems = items.filter((item) => !tabs.includes(item.id));
  const moreUrgent = moreItems.some((item) => item.urgent && item.count);

  function select(id: Id) {
    sheet.current?.close();
    onSelect(id);
    window.scrollTo({ top: 0 });
  }

  const row = (item: DashboardNavItem<Id>) => (
    <button aria-current={active === item.id ? "page" : undefined} className="admin-nav-button" key={item.id} onClick={() => select(item.id)} type="button">
      <DashboardIcon name={item.icon} />
      <span>{item.label}</span>
      {item.count ? <b className={item.urgent ? "urgent" : undefined}>{item.count}</b> : null}
    </button>
  );

  return (
    <>
      <aside className="admin-sidebar">
        <Link className="admin-mini-brand" href="/">
          <Image src="/brand/mindease-app-icon.svg" alt="" width={44} height={44} />
          <span>MindEase</span>
        </Link>
        <nav aria-label={label}>{items.map(row)}</nav>
        <button className="admin-signout" onClick={onSignOut} type="button">Sign out</button>
      </aside>

      <nav aria-label={label} className="dash-tabbar">
        {tabItems.map((item) => (
          <button aria-current={active === item.id ? "page" : undefined} key={item.id} onClick={() => select(item.id)} type="button">
            <DashboardIcon name={item.icon} />
            <span>{item.tabLabel ?? item.label}</span>
            {item.urgent && item.count ? <b>{item.count}</b> : null}
          </button>
        ))}
        <button aria-haspopup="dialog" className={tabs.includes(active) ? undefined : "current"} onClick={() => sheet.current?.showModal()} type="button">
          <DashboardIcon name="more" />
          <span>More</span>
          {moreUrgent ? <i><span className="dash-sr">Something needs your attention</span></i> : null}
        </button>
      </nav>

      <dialog aria-label="More sections" className="dash-sheet" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }} ref={sheet}>
        <div className="dash-sheet-body">
          <header><strong>More</strong><button onClick={() => sheet.current?.close()} type="button">Done</button></header>
          <div className="dash-sheet-list">{moreItems.map(row)}</div>
          <button className="dash-sheet-signout" onClick={onSignOut} type="button">Sign out</button>
        </div>
      </dialog>
    </>
  );
}
