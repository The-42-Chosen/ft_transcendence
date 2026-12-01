"use client";

import Nav from '@/components/commons/Nav';
import Logo from '@/components/commons/Logo';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center text-(--color-text-primary) shadow-md sm:block sm:h-auto sm:py-2.5">
      <div className="page-wide flex items-center justify-between gap-4">
        <Logo />
        <Nav />
      </div>
    </header>
  );
}
