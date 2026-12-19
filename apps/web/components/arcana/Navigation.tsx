"use client";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import s from "./dashboard.module.css";

// Follow the actual link bounds so the highlight also travels vertically in the phone grid.
export function Navigation({children,active,label}:{children:ReactNode;active:string;label?:string}) {
  const ref=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const nav=ref.current;
    if (!nav) return;
    const move=(link:HTMLElement|null)=>{
      if (!link) return;
      nav.style.setProperty("--x",link.offsetLeft+"px");
      nav.style.setProperty("--y",link.offsetTop+"px");
      nav.style.setProperty("--w",link.offsetWidth+"px");
      nav.style.setProperty("--h",link.offsetHeight+"px");
    };
    const reset=()=>move(nav.querySelector("[aria-current]"));
    const preview=(e:Event)=>{
      if(e.target instanceof Element) move(e.target.closest("a"));
    };
    nav.addEventListener("pointerover",preview);
    nav.addEventListener("focusin",preview);
    nav.addEventListener("pointerleave",reset);
    nav.addEventListener("focusout",reset);
    const observer=new ResizeObserver(reset);
    observer.observe(nav);
    nav.querySelectorAll("a").forEach(link=>observer.observe(link));
    reset();
    return ()=>{
      observer.disconnect();
      nav.removeEventListener("pointerover",preview);
      nav.removeEventListener("focusin",preview);
      nav.removeEventListener("pointerleave",reset);
      nav.removeEventListener("focusout",reset);
    };
  },[active]);
  return <nav ref={ref} aria-label={label??"My Arcana"} className={label?s.versions:s.nav}>
    <span aria-hidden className={s.marker}/>
    {children}
  </nav>;
}
