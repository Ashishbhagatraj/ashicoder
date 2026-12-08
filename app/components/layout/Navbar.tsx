// // components/Navbar.tsx
// "use client";
// import { useState } from "react";
// import Link from "next/link";
// import { usePathname } from "next/navigation";


// const navItems = [
//   { label: "Home",        path: "/" },
//   { label: "C",           path: "/c/c-home/" },
//   { label: "C++",         path: "/cpp/cpp-home/" },
//   { label: "JAVA",        path: "/java/java-home/" },
//   { label: "PYTHON",      path: "/python/python-home/" },
//   // { label: "SQL",         path: "/sql/sql-home/" },
//   // { label: "HTML",        path: "/html/html-home/" },
//   // { label: "CSS",         path: "/css/css-home/" },
//   // { label: "JAVA-SCRIPT", path: "/javascript/javascript-home/" },
//   // { label: "REACT-JS",    path: "/react/react-home/" },
//   // { label: "NODE-JS",     path: "/node/node-home/" },
//   // { label: "J2EE",        path: "/j2ee/j2ee-home/" },
//   // { label: "DJANGO",      path: "/django/django-home/" },
//   // { label: "KOTLIN",      path: "/kotlin/kotlin-home/" },
//   // { label: "SWIFT",       path: "/swift/swift-home/" },
//   // { label: "RUST",        path: "/rust/rust-home/" },
//   // { label: "GO",          path: "/go/go-home/" },
//   // { label: "RUBY",        path: "/ruby/ruby-home/" },
//   // { label: "MongoDB",     path: "/mongodb/mongodb-home/" },
// ];

// const handleAuthClick = () => {
//   alert("🚀 Login feature is coming soon. Stay tuned!");
// };

// interface NavProps {
//   onSidebarToggle: () => void;
//   sidebarOpen: boolean;
// }

// const Navbar = ({ onSidebarToggle, sidebarOpen }: NavProps) => {
//   const pathname = usePathname();

//   return (
//     <nav className="navbar">

//       {/* TOP BAR */}
//       <div className="topbar">

//         <button
//           className="hamburger"
//           onClick={onSidebarToggle}
//           aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
//           aria-expanded={sidebarOpen}
//         >
//           <span
//             className="hLine"
//             style={sidebarOpen ? { transform: "rotate(45deg) translate(5px, 5px)" } : {}}
//           />
//           <span
//             className="hLine"
//             style={sidebarOpen ? { opacity: 0 } : {}}
//           />
//           <span
//             className="hLine"
//             style={sidebarOpen ? { transform: "rotate(-45deg) translate(5px, -5px)" } : {}}
//           />
//         </button>

//         <Link href="/" className="brand">ASHI-CODER</Link>

//         <div className="topbarRight">
//           {/* ✅ Sahi syntax — plain string concatenation */}
//           <button onClick={handleAuthClick} className="btn btnSolid">Sign In</button>
//           <button onClick={handleAuthClick} className="btn btnSolid">Sign Up</button>
//         </div>

//       </div>

//       {/* NAV LINKS BAR */}
//       <div className="navlinks">
//         {navItems.map((item) => (
//           <Link
//             key={item.label}
//             href={item.path}
          
//             className={`link ${pathname === item.path ? "active" : ""}`}
//           >
//             {item.label}
//           </Link>
//         ))}
//       </div>

//     </nav>
//   );
// };

// export default Navbar;


// components/Navbar.tsx
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Home",        path: "/" },
  { label: "C",           path: "/c/c-home/" },
  { label: "C++",         path: "/cpp/cpp-home/" },
  { label: "JAVA",        path: "/java/java-home/" },
  { label: "PYTHON",      path: "/python/python-home/" },
  // { label: "SQL",         path: "/sql/sql-home/" },
  // { label: "HTML",        path: "/html/html-home/" },
  // { label: "CSS",         path: "/css/css-home/" },
  // { label: "JAVA-SCRIPT", path: "/javascript/javascript-home/" },
  // { label: "REACT-JS",    path: "/react/react-home/" },
  // { label: "NODE-JS",     path: "/node/node-home/" },
  // { label: "J2EE",        path: "/j2ee/j2ee-home/" },
  // { label: "DJANGO",      path: "/django/django-home/" },
  // { label: "KOTLIN",      path: "/kotlin/kotlin-home/" },
  // { label: "SWIFT",       path: "/swift/swift-home/" },
  // { label: "RUST",        path: "/rust/rust-home/" },
  // { label: "GO",          path: "/go/go-home/" },
  // { label: "RUBY",        path: "/ruby/ruby-home/" },
  // { label: "MongoDB",     path: "/mongodb/mongodb-home/" },
];

// ---- Drawer buttons (Tutorials / Interview Questions / Compilers) ----
// Yahan ke paths apne routes ke hisaab se badal lena
const dropdowns = [
  {
    label: "Tutorials",
    links: navItems.filter((i) => i.path !== "/"),
  },
  {
    label: "Interview Questions",
    links: [
      { label: "C Interview Questions",      path: "/c/c-interview-questions/" },
      { label: "C++ Interview Questions",    path: "/cpp/cpp-interview-questions/" },
      { label: "Java Interview Questions",   path: "/java/java-interview-questions/" },
      { label: "Python Interview Questions", path: "/python/python-interview-questions/" },
    ],
  },
  {
    label: "Compilers",
    links: [
      { label: "C Compiler",      path: "/compiler/c/" },
      { label: "C++ Compiler",    path: "/compiler/cpp/" },
      { label: "Java Compiler",   path: "/compiler/java/" },
      { label: "Python Compiler", path: "/compiler/python/" },
    ],
  },
];

const handleAuthClick = () => {
  alert("🚀 Login feature is coming soon. Stay tuned!");
};

// ✅ Mobile menu: CSS par depend nahi karta, sab styles yahin inline hain
const MobileMenu = ({
  top,
  onNavigate,
  menuRef,
}: {
  top: number;
  onNavigate: () => void;
  menuRef: React.Ref<HTMLDivElement>;
}) => (
  <div
    ref={menuRef}
    style={{
      position: "fixed", left: 0, right: 0, top,
      maxHeight: `calc(100vh - ${top}px)`,
      zIndex: 9999, overflowY: "auto", background: "#fff", color: "#1d2433",
      boxShadow: "0 12px 24px rgba(0,0,0,0.18)",
    }}
  >
    {dropdowns.map((d) => (
      <details key={d.label} style={{ borderBottom: "1px solid #dde2ec" }}>
        <summary style={{ padding: "14px 16px", fontWeight: 600, cursor: "pointer" }}>
          {d.label}
        </summary>
        {d.links.map((l) => (
          <Link
            key={l.path}
            href={l.path}
            onClick={onNavigate}
            style={{ display: "block", padding: "10px 16px 10px 32px", color: "inherit", textDecoration: "none" }}
          >
            {l.label}
          </Link>
        ))}
      </details>
    ))}
  </div>
);

interface NavProps {
  onSidebarToggle: () => void;
  sidebarOpen: boolean;
}

const Navbar = ({ onSidebarToggle, sidebarOpen }: NavProps) => {
  const pathname = usePathname();
  const [active, setActive] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const pointerType = useRef<string>("mouse");

  const menuRef = useRef<HTMLDivElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  // ✅ Hamburger menu khula ho aur menu/hamburger ke bahar kuch bhi dabe -> band
  useEffect(() => {
    if (!sidebarOpen) return;
    const onOutside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || hamburgerRef.current?.contains(t)) return;
      onSidebarToggle();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSidebarToggle();
    };
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen, onSidebarToggle]);

  // Portal ke liye (sirf browser me)
  const [mounted, setMounted] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  useEffect(() => setMounted(true), []);

  // Mobile menu ko navbar ke bilkul niche rakhne ke liye
  useEffect(() => {
    if (!sidebarOpen) return;
    const update = () => {
      if (navRef.current) setMenuTop(navRef.current.getBoundingClientRect().bottom);
    };
    update();
    window.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sidebarOpen]);

  // Page badalne par dropdown band
  useEffect(() => {
    setActive(null);
  }, [pathname]);

  // Bahar click/tap ya Esc dabane par band
  useEffect(() => {
    const onOutside = (e: Event) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActive(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const renderDrawerButtons = (variant: "ddDesktop" | "ddMobile") => (
    <div className={`ddGroup ${variant}`}>
      {dropdowns.map((d, i) => (
        <button
          key={d.label}
          type="button"
          className={`ddBtn ${active === i ? "ddOn" : ""}`}
          aria-expanded={active === i}
          aria-haspopup="true"
          onPointerDown={(e) => { pointerType.current = e.pointerType; }}
          onPointerEnter={(e) => {
            pointerType.current = e.pointerType;
            if (e.pointerType === "mouse") setActive(i); // cursor aate hi khule
          }}
          onClick={() =>
            // mouse: hover se khul chuka hota hai; touch: tap se toggle
            setActive((prev) => (prev === i && pointerType.current !== "mouse" ? null : i))
          }
        >
          {d.label}
          <span className={`ddArrow ${active === i ? "ddArrowUp" : ""}`} aria-hidden="true">▾</span>
        </button>
      ))}
    </div>
  );

  return (
    <nav
      className="navbar"
      ref={navRef}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setActive(null); // cursor hatne par band
      }}
    >

      {/* TOP BAR */}
      <div className="topbar">

        <button
          ref={hamburgerRef}
          className="hamburger"
          onClick={onSidebarToggle}
          aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={sidebarOpen}
        >
          <span
            className="hLine"
            style={sidebarOpen ? { transform: "rotate(45deg) translate(5px, 5px)" } : {}}
          />
          <span
            className="hLine"
            style={sidebarOpen ? { opacity: 0 } : {}}
          />
          <span
            className="hLine"
            style={sidebarOpen ? { transform: "rotate(-45deg) translate(5px, -5px)" } : {}}
          />
        </button>

        <Link href="/" className="brand">ASHI-CODER</Link>

        {/* ✅ NEW: brand aur Sign In ke beech 3 drawer buttons (desktop) */}
        {renderDrawerButtons("ddDesktop")}

        <div className="topbarRight">
          <button onClick={handleAuthClick} className="btn btnSolid">Sign In</button>
          <button onClick={handleAuthClick} className="btn btnSolid">Sign Up</button>
        </div>

      </div>

      {/* NAV LINKS BAR */}
      <div className="navlinks">
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.path}
            className={`link ${pathname === item.path ? "active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {/* ✅ NEW: panels navbar ke bilkul niche (anchor zero-height hai, isliye navbar ki CSS se fark nahi padta) */}
      <div className="ddAnchor">
      {active !== null && (
        <div className="ddPanel" role="region" aria-label={dropdowns[active].label}>
          <button
            type="button"
            className="ddClose"
            aria-label="Close"
            onClick={() => setActive(null)}
          >
            ✕
          </button>
          <h3 className="ddTitle">{dropdowns[active].label}</h3>
          <div className="ddGrid">
            {dropdowns[active].links.map((l) => (
              <Link key={l.path} href={l.path} onClick={() => setActive(null)}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      </div>

      {/* ✅ NEW: hamburger dabane par mobile menu (document.body par draw hota hai) */}
      {mounted &&
        sidebarOpen &&
        createPortal(
          <MobileMenu top={menuTop} menuRef={menuRef} onNavigate={() => onSidebarToggle()} />,
          document.body
        )}

    </nav>
  );
};

// ✅ NEW: Mobile par ye 3 items hamburger (sidebar) ke andar dikhte hain.
// Ise apne Sidebar component me sabse upar laga do (neeche dekho).
export const MobileDrawerLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
  <div className="mdWrap">
    {dropdowns.map((d) => (
      <details key={d.label} className="mdItem">
        <summary>{d.label}</summary>
        {d.links.map((l) => (
          <Link key={l.path} href={l.path} onClick={onNavigate}>
            {l.label}
          </Link>
        ))}
      </details>
    ))}
  </div>
);

export default Navbar;