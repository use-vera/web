"use client";

import { useLenis } from "lenis/react";
import type { AnchorHTMLAttributes, MouseEvent } from "react";

const DURATION_S = 1.2;
/* easeInOutCubic: eases away from the link and settles on the section. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

interface ScrollLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> {
  /** The id of the element on this page to scroll to. Give it tabIndex={-1} so the keyboard carries on from there. */
  targetId: string;
}

/**
 * A link to a section of the same page that glides there. Without Lenis
 * (reduced motion, or before it loads) it's an ordinary link and jumps.
 */
const ScrollLink = ({ targetId, ...props }: ScrollLinkProps) => {
  const lenis = useLenis();
  const hash = `#${targetId}`;

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    const target = document.getElementById(targetId);
    if (!lenis || !target || opensElsewhere) {
      return;
    }

    event.preventDefault();
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", hash);
    }
    lenis.scrollTo(target, {
      duration: DURATION_S,
      easing: easeInOut,
      onComplete: () => target.focus({ preventScroll: true }),
    });
  };

  return <a {...props} href={hash} onClick={handleClick} />;
};

export default ScrollLink;
