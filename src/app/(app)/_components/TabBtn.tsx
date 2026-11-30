import clsx from "clsx";

/** One tab of a `tab-bar` above an editor's form: the draft editor's tabs and
 *  the creative dialog's. Brand primary when active, like the Settings tab
 *  bar — one tab-bar vocabulary across the app (user, 2026-09-12). */
export default function TabBtn({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "tab-bar__tab inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition",
        active
          ? "tab-bar__tab--active border-brand-primary text-brand-primary"
          : "border-transparent text-slate-500 hover:text-slate-700",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
