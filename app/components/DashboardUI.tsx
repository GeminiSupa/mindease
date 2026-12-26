"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { DashboardIcon, type DashboardIconName } from "./DashboardIcon";

export type Tone = "ok" | "warn" | "danger" | "info" | "neutral";

/** A small coloured label for the state of something. */
export function Status({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`dash-status ${tone}`}>{children}</span>;
}

export function Avatar({ name, photo }: { name: string; photo?: string }) {
  return photo
    ? <Image alt="" className="dash-avatar" height={36} src={photo} unoptimized width={36} />
    : <span aria-hidden="true" className="dash-avatar">{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}

/** Day and month as a small calendar page, in the given timezone. */
export function DateTile({ iso, zone }: { iso: string; zone?: string }) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return <span aria-hidden="true" className="dash-date"><b>–</b></span>;
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, ...options }).format(date);
  return <span aria-hidden="true" className="dash-date"><small>{part({ month: "short" })}</small><b>{part({ day: "numeric" })}</b></span>;
}

type PopMenuProps = { label: string; trigger?: React.ReactNode; buttonClassName?: string; disabled?: boolean; children: React.ReactNode };

/** A button that opens a short list of actions. Less common and permanent actions live here, away from the main one. */
export function PopMenu({ label, trigger, buttonClassName = "dash-more", disabled, children }: PopMenuProps) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function toggle() {
    // Opens upwards near the bottom of the screen, clear of the phone tab bar.
    setUp((button.current?.getBoundingClientRect().bottom ?? 0) > window.innerHeight - 260);
    setOpen(!open);
  }

  return (
    <div className="dash-pop" ref={root}>
      <button aria-controls={id} aria-expanded={open} aria-label={label} className={buttonClassName} disabled={disabled} onClick={toggle} ref={button} type="button">
        {trigger ?? <DashboardIcon name="more" />}
      </button>
      {open ? <div className={`dash-menu ${up ? "up" : ""}`} id={id} onClick={(event) => { if ((event.target as Element).closest("button, a")) setOpen(false); }}>{children}</div> : null}
    </div>
  );
}

type RowProps = {
  /** Avatar, date tile or icon. */
  lead?: React.ReactNode;
  title: React.ReactNode;
  /** One or more short lines under the title. */
  children?: React.ReactNode;
  /** Facts lined up in columns on wide screens, and stacked under the title on phones. */
  cols?: React.ReactNode[];
  status?: React.ReactNode;
  actions?: React.ReactNode;
  /** Forms and long text that belong to this row, shown below it. */
  below?: React.ReactNode;
};

const Cols = ({ cols }: { cols?: React.ReactNode[] }) => (cols?.length ? <span className="dash-row-cols">{cols.map((col, index) => <span key={index}>{col}</span>)}</span> : null);

/** One item in a list: who or what, a line of detail, its state, then its actions. */
export function Row({ lead, title, children, cols, status, actions, below }: RowProps) {
  return (
    <li className="dash-row">
      <div className="dash-row-line">
        {lead}
        <div className="dash-row-main"><strong>{title}</strong>{children}</div>
        <Cols cols={cols} />
        {status ? <div className="dash-row-status">{status}</div> : null}
        {actions ? <div className="dash-row-actions">{actions}</div> : null}
      </div>
      {below ? <div className="dash-row-below">{below}</div> : null}
    </li>
  );
}

type FoldRowProps = RowProps & { open: boolean; onToggle: () => void };

/** A list item that opens in place to show its details. The whole line is the button. */
export function FoldRow({ lead, title, children, cols, status, open, onToggle, below }: FoldRowProps) {
  const id = useId();
  // Built when first opened, then only hidden, so anything typed inside is still there next time.
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return (
    <li className={`dash-row dash-fold ${open ? "open" : ""}`}>
      <button aria-controls={id} aria-expanded={open} className="dash-row-line" onClick={onToggle} type="button">
        {lead}
        <span className="dash-row-main"><strong>{title}</strong>{children}</span>
        <Cols cols={cols} />
        {status ? <span className="dash-row-status">{status}</span> : null}
        <DashboardIcon name="chevron" />
      </button>
      {opened ? <div className="dash-row-below" hidden={!open} id={id}>{below}</div> : null}
    </li>
  );
}

/** A task with one place to go to do it. */
export function TaskRow({ icon, title, detail, count, href, onClick }: { icon: DashboardIconName; title: string; detail: string; count?: number; href?: string; onClick?: () => void }) {
  const inner = <><DashboardIcon name={icon} /><span className="dash-row-main"><strong>{title}</strong><small>{detail}</small></span>{count ? <b>{count}</b> : null}<DashboardIcon name="chevron" /></>;
  return <li>{href ? <a className="dash-task" href={href}>{inner}</a> : <button className="dash-task" onClick={onClick} type="button">{inner}</button>}</li>;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="empty-state"><strong>{title}</strong>{children ? <p>{children}</p> : null}</div>;
}

/** Key numbers in one strip. Each one opens the page it comes from. */
export function StatStrip({ label, className = "", items }: { label: string; className?: string; items: Array<{ label: string; value: React.ReactNode; onClick?: () => void }> }) {
  return (
    <section aria-label={label} className={`dash-stats ${className}`}>
      {items.map((item) => {
        const inner = <><span>{item.label}</span><strong>{item.value}</strong></>;
        return item.onClick ? <button key={item.label} onClick={item.onClick} type="button">{inner}</button> : <div key={item.label}>{inner}</div>;
      })}
    </section>
  );
}

/** A row of choices where one is on. */
export function Segmented<Value extends string>({ label, options, value, disabled, onChange }: { label: string; disabled?: boolean; options: Array<{ value: Value; label: string }>; value: Value; onChange: (value: Value) => void }) {
  return (
    <div aria-label={label} className="dash-segmented" role="group">
      {options.map((option) => <button aria-pressed={value === option.value} disabled={disabled} key={option.value} onClick={() => onChange(option.value)} type="button">{option.label}</button>)}
    </div>
  );
}
