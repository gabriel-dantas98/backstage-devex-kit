import {
  cloneElement,
  useId,
  useLayoutEffect,
  useState,
  useRef,
  type ReactElement,
  type AriaAttributes,
} from 'react';
import { createPortal } from 'react-dom';

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactElement<AriaAttributes>;
}) {
  const id = useId();
  const target = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = !dismissed && (hovered || focused);
  useLayoutEffect(() => {
    const anchor = target.current;
    const floating = tip.current;
    if (!open || !anchor || !floating) return undefined;
    const place = () => {
      const { top, bottom, left, width } = anchor.getBoundingClientRect();
      const h = floating.offsetHeight;
      const w = floating.offsetWidth;
      const above = top > h + 6 || bottom + h > window.innerHeight;
      floating.style.top = `${Math.max(
        6,
        Math.min(above ? top - h : bottom, window.innerHeight - h - 6),
      )}px`;
      floating.style.left = `${Math.max(
        6,
        Math.min(left + (width - w) / 2, window.innerWidth - w - 6),
      )}px`;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDismissed(true);
        setHovered(false);
      }
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open, content]);
  const describedBy = [
    children.props['aria-describedby'],
    open ? id : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <span
      className="dxp-trigger"
      onMouseEnter={() => {
        setHovered(true);
        setDismissed(false);
      }}
      onMouseLeave={() => setHovered(false)}
      onFocus={event => {
        setFocused(event.target.matches(':focus-visible'));
        setDismissed(false);
      }}
      onBlur={() => setFocused(false)}
      ref={target}
    >
      {cloneElement(children, { 'aria-describedby': describedBy || undefined })}
      {open &&
        createPortal(
          <span className="dxp-tip" ref={tip} id={id} role="tooltip">
            <span>{content}</span>
          </span>,
          document.body,
        )}
    </span>
  );
}
