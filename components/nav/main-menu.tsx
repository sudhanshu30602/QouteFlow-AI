"use client";

import { Menu } from "@base-ui/react/menu";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface NavLink {
  href: string;
  label: string;
}

/** Wide screens show the main links with the rest under More. Narrow ones have everything under Menu. */
export function MainMenu({ main, more }: { main: NavLink[]; more: NavLink[] }) {
  return (
    <nav aria-label="Main" className="flex items-center gap-4 text-sm whitespace-nowrap">
      {main.map(({ href, label }) => (
        <Link key={href} href={href} className="hidden hover:underline lg:inline">
          {label}
        </Link>
      ))}
      <Menu.Root>
        <Menu.Trigger className="inline-flex h-8 items-center gap-1 rounded-lg px-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted">
          <span className="lg:hidden">Menu</span>
          <span className="hidden lg:inline">More</span>
          <ChevronDown aria-hidden className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="start" sideOffset={6} className="z-50">
            <Menu.Popup className="max-h-(--available-height) min-w-48 overflow-y-auto rounded-lg border bg-background p-1 text-sm shadow-md outline-none">
              {[...main, ...more].map(({ href, label }, i) => (
                <Menu.LinkItem
                  key={href}
                  closeOnClick
                  render={<Link href={href} />}
                  className={cn("block rounded-md px-3 py-2 outline-none data-highlighted:bg-muted", i < main.length && "lg:hidden")}
                >
                  {label}
                </Menu.LinkItem>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </nav>
  );
}
