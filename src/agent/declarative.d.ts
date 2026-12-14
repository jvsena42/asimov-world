/**
 * The WebMCP declarative attributes (docs/DESIGN.md §3.7): a form with `toolname` and
 * `tooldescription` becomes a tool an agent can call, its named fields the tool's inputs.
 */
import 'react';

declare module 'react' {
  interface FormHTMLAttributes<T> extends HTMLAttributes<T> {
    toolname?: string;
    tooldescription?: string;
    /** Present (as "") to let an agent submit the form without the reader pressing a button. */
    toolautosubmit?: '';
  }
  interface SelectHTMLAttributes<T> extends HTMLAttributes<T> {
    toolparamdescription?: string;
  }
  interface InputHTMLAttributes<T> extends HTMLAttributes<T> {
    toolparamdescription?: string;
  }
}
