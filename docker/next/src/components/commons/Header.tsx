"use client";

import Nav from '@/components/commons/Nav';
import Logo from '@/components/commons/Logo';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center text-(--color-text-primary) shadow-md sm:h-20">
      <div className="page-wide flex items-center justify-between gap-4">
        <Logo />
        <Nav />
      </div>
    </header>
  );
}
