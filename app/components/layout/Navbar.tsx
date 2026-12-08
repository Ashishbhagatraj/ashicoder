// "use client";
// import { useEffect, useRef, useState } from "react";
// import Link from "next/link";
// import { createPortal } from "react-dom";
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

// // ---- Drawer buttons (Tutorials / Interview Questions / Compilers) ----
// // Har button (label) ke andar jitne chaho utne sections: har section = title + links.
// // Naya section jodna ho to sections ke andar ek aur { title, links } likh do.
// // Paths apne routes ke hisaab se badal lena.
// type NavLink = { label: string; path: string };
// type Section = { title: string; links: NavLink[] };

// const menuData: { label: string; sections: Section[] }[] = [
//   {
//     label: "Tutorials",
//     sections: [
//       {
//         title: "Programming language",
//         links: [
//           { label: "C",      path: "/c/c-home/" },
//           { label: "C++",    path: "/cpp/cpp-home/" },
//           { label: "Java",   path: "/java/java-home/" },
//           { label: "Python", path: "/python/python-home/" },
//         ],
//       },
//       // {
//       //   title: "Backend",
//       //   links: [
//       //     { label: "DBMS",    path: "/dbms/dbms-home/" },
//       //     { label: "SQL",     path: "/sql/sql-home/" },
//       //     { label: "MongoDB", path: "/mongodb/mongodb-home/" },
//       //   ],
//       // },
//       // {
//       //   title: "Web Development",
//       //   links: [
//       //     { label: "HTML",       path: "/html/html-home/" },
//       //     { label: "CSS",        path: "/css/css-home/" },
//       //     { label: "JavaScript", path: "/javascript/javascript-home/" },
//       //     { label: "React JS",   path: "/react/react-home/" },
//       //   ],
//       // },
//       // {
//       //   title: "Frameworks",
//       //   links: [
//       //     { label: "Node JS", path: "/node/node-home/" },
//       //     { label: "Django",  path: "/django/django-home/" },
//       //     { label: "J2EE",    path: "/j2ee/j2ee-home/" },
//       //   ],
//       // },
//       // {
//       //   title: "Computer Fundamentals",
//       //   links: [
//       //     { label: "Data Structure",    path: "/dsa/dsa-home/" },
//       //     { label: "Operating System",  path: "/os/os-home/" },
//       //     { label: "Computer Network",  path: "/cn/cn-home/" },
//       //   ],
//       // },
//     ],
//   },
//   {
//     label: "Practice Hub",
//     sections: [
//       {
//         title: "Interview Questions",
//         links: [
//           { label: "C Interview Questions",      path: "/c/c-interview/" },
//           { label: "C++ Interview Questions",    path: "/cpp/cpp-interview/" },
//           { label: "Java Interview Questions",   path: "/java/java-interview/" },
//           { label: "Python Interview Questions", path: "/python/python-interview/" },
//         ],
//       },
//       {
//         title: "Coding Practice",
//         links: [
//           { label: "C Coding Practice", path: "/c/c-mcq/" },
//           { label: "Cpp Coding Practice",  path: "/cpp/cpp-mcq/" },
//           { label: "Java Coding Practice", path: "/java/java-mcq/" },
//           { label: "Python Coding Practice",  path: "/python/python-mcq/" },
//         ],
//       },
//        {
//         title: "MCQ",
//         links: [
//           { label: "C MCQ", path: "/c/c-mcq/" },
//           { label: "Cpp MCQ",  path: "/cpp/cpp-mcq/" },
//           { label: "Java MCQ", path: "/java/java-mcq/" },
//           { label: "Python MCQ",  path: "/python/python-mcq/" },
//         ],
//       },
//     ],
//   },
//   {
//     label: "Tools",
//     sections: [
//       {
//         title: "Compilers",
//         links: [
//           { label: "C Compilers",      path: "/components/Compiler/C/" },
//           { label: "C++ Compilers",    path: "/components/Compiler/Cpp/" },
//           { label: "Java Compilers",   path: "/components/Compiler/Java/" },
//           { label: "Python Compilers", path: "/components/Compiler/Python/" },
          
//         ],
//       },
      
//       // {
//       //   title: "Backend",
//       //   links: [{ label: "SQL", path: "/compiler/sql/" }],
//       // },
//     ],
//   },
// ];

// // Neeche ka hissa chhedna nahi hai (menuData ko menu ke format me badalta hai)
// const dropdowns = menuData.map((m) => ({ label: m.label, groups: m.sections }));

// const handleAuthClick = () => {
//   alert("🚀 Login feature is coming soon. Stay tuned!");
// };

// // ✅ Mobile menu: CSS par depend nahi karta, sab styles yahin inline hain
// const MobileMenu = ({
//   top,
//   onNavigate,
//   menuRef,
// }: {
//   top: number;
//   onNavigate: () => void;
//   menuRef: React.Ref<HTMLDivElement>;
// }) => (
//   <div
//     ref={menuRef}
//     className="mMenu"
//     style={{
//       position: "fixed", left: 0, right: 0, top,
//       maxHeight: `calc(100vh - ${top}px)`,
//       zIndex: 9999, overflowY: "auto",
//       boxShadow: "2px 12px 24px rgba(0,0,0,0.18)",
//     }}
//   >
//     {dropdowns.map((d) => (
//       <details key={d.label} style={{ borderBottom: "2px solid #0c0b0b" }}>
//         <summary style={{ padding: "14px 16px", fontWeight: 600, cursor: "pointer" }}>
//           {d.label}
//         </summary>
//         {d.groups.map((g) => (
//           <details key={g.title}>
//             <summary style={{ padding: "10px 16px 10px 28px", fontWeight: "bold", cursor: "pointer", opacity: 0.85,color:"black", }}>
//               {g.title}
//             </summary>
//             {g.links.map((l) => (
//               <Link
//                 key={l.path}
//                 href={l.path}
//                 onClick={onNavigate}
//                 style={{ display: "block", padding: "10px 16px 10px 44px", textDecoration: "none", fontWeight: "bold" }}
//               >
//                 {l.label}
//               </Link>
//             ))}
//           </details>
//         ))}
//       </details>
//     ))}
//   </div>
// );

// interface NavProps {
//   onSidebarToggle: () => void;
//   sidebarOpen: boolean;
// }

// const Navbar = ({ onSidebarToggle, sidebarOpen }: NavProps) => {
//   const pathname = usePathname();
//   const [active, setActive] = useState<number | null>(null);
//   const navRef = useRef<HTMLElement>(null);
//   const pointerType = useRef<string>("mouse");

//   const menuRef = useRef<HTMLDivElement>(null);
//   const hamburgerRef = useRef<HTMLButtonElement>(null);

//   // ✅ Hamburger menu khula ho aur menu/hamburger ke bahar kuch bhi dabe -> band
//   useEffect(() => {
//     if (!sidebarOpen) return;
//     const onOutside = (e: PointerEvent) => {
//       const t = e.target as Node;
//       if (menuRef.current?.contains(t) || hamburgerRef.current?.contains(t)) return;
//       onSidebarToggle();
//     };
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === "Escape") onSidebarToggle();
//     };
//     document.addEventListener("pointerdown", onOutside);
//     document.addEventListener("keydown", onKey);
//     return () => {
//       document.removeEventListener("pointerdown", onOutside);
//       document.removeEventListener("keydown", onKey);
//     };
//   }, [sidebarOpen, onSidebarToggle]);

//   // Portal ke liye (sirf browser me)
//   const [mounted, setMounted] = useState(false);
//   const [menuTop, setMenuTop] = useState(0);
//   useEffect(() => setMounted(true), []);

//   // Mobile menu ko navbar ke bilkul niche rakhne ke liye
//   useEffect(() => {
//     if (!sidebarOpen) return;
//     const update = () => {
//       if (navRef.current) setMenuTop(navRef.current.getBoundingClientRect().bottom);
//     };
//     update();
//     window.addEventListener("scroll", update);
//     window.addEventListener("resize", update);
//     return () => {
//       window.removeEventListener("scroll", update);
//       window.removeEventListener("resize", update);
//     };
//   }, [sidebarOpen]);

//   // Page badalne par dropdown band
//   useEffect(() => {
//     setActive(null);
//   }, [pathname]);

//   // Bahar click/tap ya Esc dabane par band
//   useEffect(() => {
//     const onOutside = (e: Event) => {
//       if (navRef.current && !navRef.current.contains(e.target as Node)) {
//         setActive(null);
//       }
//     };
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === "Escape") setActive(null);
//     };
//     document.addEventListener("mousedown", onOutside);
//     document.addEventListener("touchstart", onOutside);
//     document.addEventListener("keydown", onKey);
//     return () => {
//       document.removeEventListener("mousedown", onOutside);
//       document.removeEventListener("touchstart", onOutside);
//       document.removeEventListener("keydown", onKey);
//     };
//   }, []);

//   const renderDrawerButtons = (variant: "ddDesktop" | "ddMobile") => (
//     <div className={`ddGroup ${variant}`}>
//       {dropdowns.map((d, i) => (
//         <button
//           key={d.label}
//           type="button"
//           className={`ddBtn ${active === i ? "ddOn" : ""}`}
//           aria-expanded={active === i}
//           aria-haspopup="true"
//           onPointerDown={(e) => { pointerType.current = e.pointerType; }}
//           onPointerEnter={(e) => {
//             pointerType.current = e.pointerType;
//             if (e.pointerType === "mouse") setActive(i); // cursor aate hi khule
//           }}
//           onClick={() =>
//             // mouse: hover se khul chuka hota hai; touch: tap se toggle
//             setActive((prev) => (prev === i && pointerType.current !== "mouse" ? null : i))
//           }
//         >
//           {d.label}
//           <span className={`ddArrow ${active === i ? "ddArrowUp" : ""}`} aria-hidden="true">▾</span>
//         </button>
//       ))}
//     </div>
//   );

//   return (
//     <nav
//       className="navbar"
//       ref={navRef}
//       onPointerLeave={(e) => {
//         if (e.pointerType === "mouse") setActive(null); // cursor hatne par band
//       }}
//     >

//       {/* TOP BAR */}
//       <div className="topbar">

//         <button
//           ref={hamburgerRef}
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

//         <Link href="/" className="brand">Ashi-Coder</Link>

//         {/* ✅ NEW: brand aur Sign In ke beech 3 drawer buttons (desktop) */}
//         {renderDrawerButtons("ddDesktop")}

//         <div className="topbarRight">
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

//       {/* ✅ NEW: panels navbar ke bilkul niche (anchor zero-height hai, isliye navbar ki CSS se fark nahi padta) */}
//       <div className="ddAnchor">
//       {active !== null && (
//         <div className="ddPanel" role="region" aria-label={dropdowns[active].label}>
//           <button
//             type="button"
//             className="ddClose"
//             aria-label="Close"
//             onClick={() => setActive(null)}
//           >
//             ✕
//           </button>
//           <div className="ddGroups">
//             {dropdowns[active].groups.map((g) => (
//               <div key={g.title}>
//                 <h3 className="ddTitle">{g.title}</h3>
//                 <div className="ddGrid">
//                   {g.links.map((l) => (
//                     <Link key={l.path} href={l.path} onClick={() => setActive(null)}>
//                       {l.label}
//                     </Link>
//                   ))}
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       )}

//       </div>

//       {/* ✅ NEW: hamburger dabane par mobile menu (document.body par draw hota hai) */}
//       {mounted &&
//         sidebarOpen &&
//         createPortal(
//           <MobileMenu top={menuTop} menuRef={menuRef} onNavigate={() => onSidebarToggle()} />,
//           document.body
//         )}

//     </nav>
//   );
// };

// export default Navbar;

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
// Har button (label) ke andar jitne chaho utne sections: har section = title + links.
// Naya section jodna ho to sections ke andar ek aur { title, links } likh do.
// Paths apne routes ke hisaab se badal lena.
type NavLink = { label: string; path: string };
type Section = { title: string; links: NavLink[] };

const menuData: { label: string; sections: Section[] }[] = [
  {
    label: "Tutorials",
    sections: [
      {
        title: "Programming language",
        links: [
          { label: "C",      path: "/c/c-home/" },
          { label: "C++",    path: "/cpp/cpp-home/" },
          { label: "Java",   path: "/java/java-home/" },
          { label: "Python", path: "/python/python-home/" },
        ],
      },
      // {
      //   title: "Backend",
      //   links: [
      //     { label: "DBMS",    path: "/dbms/dbms-home/" },
      //     { label: "SQL",     path: "/sql/sql-home/" },
      //     { label: "MongoDB", path: "/mongodb/mongodb-home/" },
      //   ],
      // },
      // {
      //   title: "Web Development",
      //   links: [
      //     { label: "HTML",       path: "/html/html-home/" },
      //     { label: "CSS",        path: "/css/css-home/" },
      //     { label: "JavaScript", path: "/javascript/javascript-home/" },
      //     { label: "React JS",   path: "/react/react-home/" },
      //   ],
      // },
      // {
      //   title: "Frameworks",
      //   links: [
      //     { label: "Node JS", path: "/node/node-home/" },
      //     { label: "Django",  path: "/django/django-home/" },
      //     { label: "J2EE",    path: "/j2ee/j2ee-home/" },
      //   ],
      // },
      // {
      //   title: "Computer Fundamentals",
      //   links: [
      //     { label: "Data Structure",    path: "/dsa/dsa-home/" },
      //     { label: "Operating System",  path: "/os/os-home/" },
      //     { label: "Computer Network",  path: "/cn/cn-home/" },
      //   ],
      // },
    ],
  },
  {
    label: "Practice Hub",
    sections: [
      {
        title: "Interview Questions",
        links: [
          { label: "C Interview Questions",      path: "/c/c-interview/" },
          { label: "C++ Interview Questions",    path: "/cpp/cpp-interview/" },
          { label: "Java Interview Questions",   path: "/java/java-interview/" },
          { label: "Python Interview Questions", path: "/python/python-interview/" },
        ],
      },
      {
        title: "Coding Practice",
        links: [
          { label: "C Coding Practice", path: "/c/c-mcq/" },
          { label: "Cpp Coding Practice",  path: "/cpp/cpp-mcq/" },
          { label: "Java Coding Practice", path: "/java/java-mcq/" },
          { label: "Python Coding Practice",  path: "/python/python-mcq/" },
        ],
      },
       {
        title: "MCQ",
        links: [
          { label: "C MCQ", path: "/c/c-mcq/" },
          { label: "Cpp MCQ",  path: "/cpp/cpp-mcq/" },
          { label: "Java MCQ", path: "/java/java-mcq/" },
          { label: "Python MCQ",  path: "/python/python-mcq/" },
        ],
      },
    ],
  },
  {
    label: "Tools",
    sections: [
      {
        title: "Compilers",
        links: [
          { label: "C Compilers",      path: "/components/Compiler/C/" },
          { label: "C++ Compilers",    path: "/components/Compiler/Cpp/" },
          { label: "Java Compilers",   path: "/components/Compiler/Java/" },
          { label: "Python Compilers", path: "/components/Compiler/Python/" },
          
        ],
      },
      
      // {
      //   title: "Backend",
      //   links: [{ label: "SQL", path: "/compiler/sql/" }],
      // },
    ],
  },
];


// ✅ Hover effects (sirf mouse/pointer devices par; touch par sticky hover nahi hoga)
const HOVER_CSS = `
@media (hover: hover) {
  .navbar .brand,
  .navbar .link,
  .navbar .ddBtn,
  .navbar .btnSolid,
  .navbar .ddClose,
  .navbar .ddGrid a,
  .mMenu a,
  .mMenu summary {
    transition: transform .2s ease, background-color .2s ease, box-shadow .2s ease, opacity .2s ease;
  }

  /* top bar */
  .navbar .brand:hover { transform: scale(1.04); }
  .navbar .btnSolid:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0,0,0,0.25); }
  .navbar .btnSolid:active { transform: translateY(0); }

  /* nav links bar */
  .navbar .navlinks .link:hover { transform: translateY(-2px); background-color: color-mix(in srgb, currentColor 12%, transparent); }

  /* drawer buttons */
  .navbar .ddBtn:hover { transform: translateY(-1px); background-color: color-mix(in srgb, currentColor 12%, transparent); }
  .navbar .ddBtn:hover .ddArrow { transform: translateY(2px); }
  .navbar .ddClose:hover { transform: rotate(90deg) scale(1.1); }

  /* dropdown panel links */
  .navbar .ddGrid a:hover {
    transform: translateY(-3px);
    background-color: color-mix(in srgb, currentColor 10%, transparent);
    box-shadow: 0 8px 20px rgba(0,0,0,0.18);
  }

  /* mobile menu */
  .mMenu a:hover,
  .mMenu summary:hover { background-color: color-mix(in srgb, currentColor 10%, transparent); }
  .mMenu a:hover { transform: translateX(6px); }
}
.navbar .ddBtn:focus-visible,
.navbar .link:focus-visible,
.navbar .ddGrid a:focus-visible,
.mMenu a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
`;

// Neeche ka hissa chhedna nahi hai (menuData ko menu ke format me badalta hai)
const dropdowns = menuData.map((m) => ({ label: m.label, groups: m.sections }));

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
    className="mMenu"
    style={{
      position: "fixed", left: 0, right: 0, top,
      maxHeight: `calc(100vh - ${top}px)`,
      zIndex: 9999, overflowY: "auto",
      boxShadow: "2px 12px 24px rgba(0,0,0,0.18)",
    }}
  >
    {dropdowns.map((d) => (
      <details key={d.label} style={{ borderBottom: "2px solid #0c0b0b" }}>
        <summary style={{ padding: "14px 16px", fontWeight: 600, cursor: "pointer" }}>
          {d.label}
        </summary>
        {d.groups.map((g) => (
          <details key={g.title}>
            <summary style={{ padding: "10px 16px 10px 28px", fontWeight: "bold", cursor: "pointer", opacity: 0.85,color:"black", }}>
              {g.title}
            </summary>
            {g.links.map((l) => (
              <Link
                key={l.path}
                href={l.path}
                onClick={onNavigate}
                style={{ display: "block", padding: "10px 16px 10px 44px", textDecoration: "none", fontWeight: "bold" }}
              >
                {l.label}
              </Link>
            ))}
          </details>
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

      <style>{HOVER_CSS}</style>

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

        <Link href="/" className="brand">Ashi-Coder</Link>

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
          <div className="ddGroups">
            {dropdowns[active].groups.map((g) => (
              <div key={g.title}>
                <h3 className="ddTitle">{g.title}</h3>
                <div className="ddGrid">
                  {g.links.map((l) => (
                    <Link key={l.path} href={l.path} onClick={() => setActive(null)}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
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

export default Navbar;