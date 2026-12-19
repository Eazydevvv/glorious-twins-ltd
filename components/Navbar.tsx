"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, X, GraduationCap } from "lucide-react";
export default function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 p-5">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <GraduationCap color="#a1843c" />
          Glorious Twins Ltd
        </Link>
        <button
          aria-label="Toggle navigation"
          aria-expanded={open}
          type="button"
          className="rounded-lg p-2 xl:hidden"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <div
          className={
            (open ? "gt-enter flex" : "hidden") +
            " w-full flex-col gap-5 text-sm font-semibold xl:flex xl:w-auto xl:flex-row xl:items-center"
          }
        >
          {[
            ["Home", "/"],
            ["Services", "/#services"],
            ["Who we serve", "/#audience"],
            ["How it works", "/#how-it-works"],
            ["Track request", "/track"],
            ["Printing", "/request?service=digital-services&item=Printing"],
            ["Consultancy", "/request?service=consultancy&ask=1"],
            ["Make an enquiry", "/request?ask=1"],
          ].map(([name, url]) => (
            <Link
              key={name}
              href={url}
              onClick={() => setOpen(false)}
              className="last:rounded-lg last:bg-[#102E3B] last:p-3 last:text-white"
            >
              {name}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
