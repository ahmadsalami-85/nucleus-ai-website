"use client";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "./brand";
export function Nav() {
  const [open, set] = useState(false);
  return (
    <header className="mast">
      <div className="wrap bar">
        <Brand />
        <nav
          id="menu"
          className={open ? "links show" : "links"}
          aria-label="Hauptmenü"
          onClick={() => set(false)}
        >
          <a href="#funktionen">Funktionen</a>
          <a href="#ablauf">So funktioniert’s</a>
          <a href="#datenschutz">Datenschutz</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="btn gold small" href="/arbeitsbereich">
          App öffnen <ArrowUpRight size={18} />
        </a>
        <button
          className="burger"
          aria-label="Menü"
          aria-controls="menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
