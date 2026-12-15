/**
 * The page behind the page: a faint field of Morse marks and a little cloth grain, fixed behind everything. Only the
 * open space shows it (sections and cards paint over it). The marks drift slowly, and on a mouse the ones near the
 * pointer light up in marigold (PointerFx sets --fx/--fy). Styles in globals.css.
 */
export function SignalField() {
  return (
    <div aria-hidden className="signal-field">
      <div className="signal-field-base" />
      <div className="signal-field-glow" />
      <div className="signal-field-grain" />
    </div>
  );
}
